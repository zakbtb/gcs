// Télécharge les photos du catalogue dans public/images/catalogue/ (lancé avant chaque build).
// Les adresses sources sont dans data/photos-catalogue.json (généré par scripts/importer-catalogue.py).
// Le fichier source ne donne qu'une vignette de 210 px : on va chercher la photo d'origine (haute définition),
// puis on la ramène à 1000 px pour garder des pages rapides. Si l'originale est introuvable, on garde la vignette.
// Ne bloque jamais la mise en ligne : une photo qui échoue sera récupérée plus tard par la route /images/catalogue.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const racine = path.resolve(import.meta.dirname, "..");
const dossier = path.join(racine, "public", "images", "catalogue");
const COTE_MAX = 1000; // px : la fiche produit affiche la photo en 800 px
const POIDS_ORIGINALE = 40_000; // octets : en dessous, c'est une image de remplacement, pas la vraie photo
let sources = {};
try {
  sources = JSON.parse(readFileSync(path.join(racine, "data", "photos-catalogue.json"), "utf8"));
} catch {
  console.log("photos : aucune liste, rien à télécharger");
  process.exit(0);
}
mkdirSync(dossier, { recursive: true });
let sharp = null;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.log("photos : redimensionnement indisponible, les originales sont gardées telles quelles");
}
const ext = (u) => (/\.(webp|jpe?g|png)(?:$|\?)/i.exec(u)?.[1] ?? "webp").toLowerCase().replace("jpeg", "jpg");

/** Adresses possibles de la photo d'origine, à partir de l'adresse de la vignette. */
function originales(url) {
  const m = /^(https?:\/\/[^/]+\/media\/)(?:opti_image\/webp\/)?catalog\/product\/cache\/[0-9a-f]+\/(.+)\.\w+$/i.exec(url);
  return m ? ["jpg", "jpeg", "png", "webp"].map((e) => `${m[1]}catalog/product/${m[2]}.${e}`) : [];
}
async function charger(url) {
  try {
    const rep = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(20000) });
    if (!rep.ok || !(rep.headers.get("content-type") ?? "").startsWith("image/")) return null;
    return Buffer.from(await rep.arrayBuffer());
  } catch {
    return null;
  }
}
/** La meilleure photo disponible : l'originale la plus lourde, sinon la vignette. */
async function meilleure(url) {
  let best = null;
  for (const o of originales(url)) {
    const b = await charger(o);
    if (b && (!best || b.length > best.length)) best = b;
    if (best && best.length >= POIDS_ORIGINALE) return { octets: best, hd: true };
  }
  if (best && best.length >= POIDS_ORIGINALE / 2) return { octets: best, hd: true };
  const vignette = await charger(url);
  return vignette ? { octets: vignette, hd: false } : best ? { octets: best, hd: false } : null;
}
async function reduire(octets, format) {
  if (!sharp) return octets;
  try {
    const img = sharp(octets).rotate().resize(COTE_MAX, COTE_MAX, { fit: "inside", withoutEnlargement: true });
    if (format === "jpg") return await img.flatten({ background: "#ffffff" }).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
    if (format === "png") return await img.png({ compressionLevel: 9 }).toBuffer();
    return await img.webp({ quality: 84 }).toBuffer();
  } catch {
    return octets;
  }
}

const aFaire = Object.entries(sources).filter(([ref, u]) => !existsSync(path.join(dossier, `${ref}.${ext(u)}`)));
let hd = 0, vignettes = 0, ko = 0;
async function un([ref, url]) {
  const r = await meilleure(url);
  if (!r) return void ko++;
  const format = ext(url);
  writeFileSync(path.join(dossier, `${ref}.${format}`), r.hd ? await reduire(r.octets, format) : r.octets);
  if (r.hd) hd++;
  else vignettes++;
}
const debut = Date.now();
for (let i = 0; i < aFaire.length && Date.now() - debut < 240000; i += 8) await Promise.all(aFaire.slice(i, i + 8).map(un));
console.log(`photos : ${hd} en haute définition, ${vignettes} en vignette, ${ko} en échec, ${Object.keys(sources).length - aFaire.length} déjà présentes (${Math.round((Date.now() - debut) / 1000)} s)`);
