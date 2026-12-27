import "server-only";
import zlib from "node:zlib";
import { lireJson, modifierJson } from "./store";
import type { Produit } from "./types";

/**
 * Stock de la boutique, importé depuis un export de Tilko (CSV ou Excel) dans /admin/stock.
 * Tilko n'a pas d'API publique : la direction dépose l'export, le site rapproche chaque ligne d'un produit.
 * Un produit trouvé avec une quantité > 0 s'affiche « Disponible en magasin » ; les autres restent « Sur commande ».
 */
const FICHIER = "stock-magasin.json";

export type LigneStock = { cle: string; libelle: string; reference?: string; ean?: string; categorie?: string; quantite: number };
export type StockMagasin = {
  majLe?: string;
  fichier?: string;
  lignes: LigneStock[];
  /** Rapprochements faits à la main dans l'admin : id produit → clé de la ligne Tilko */
  liens: Record<string, string>;
};
const VIDE: StockMagasin = { lignes: [], liens: {} };

export async function getStockMagasin(): Promise<StockMagasin> {
  const s = await lireJson<StockMagasin>(FICHIER, VIDE);
  return { lignes: s.lignes ?? [], liens: s.liens ?? {}, majLe: s.majLe, fichier: s.fichier };
}

/* ---------------- Rapprochement ---------------- */
export const normaliser = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function referencesProduit(p: Produit) {
  return [p.accessoire?.reference, p.appareil?.reference, p.appareil?.ean, p.id].filter(Boolean).map((r) => normaliser(r!));
}

/** Associe chaque produit à sa ligne Tilko : lien manuel, puis référence, puis nom identique. */
export function rapprocher(produits: Produit[], stock: StockMagasin): Map<string, LigneStock> {
  const parCle = new Map(stock.lignes.map((l) => [l.cle, l]));
  const parRef = new Map<string, LigneStock>();
  const parNom = new Map<string, LigneStock>();
  for (const l of stock.lignes) {
    if (l.reference) parRef.set(normaliser(l.reference), l);
    if (l.ean) parRef.set(normaliser(l.ean), l);
    parNom.set(normaliser(l.libelle), l);
  }
  const resultat = new Map<string, LigneStock>();
  for (const p of produits) {
    const manuel = stock.liens[p.id];
    if (manuel === "") continue; // « aucun » choisi à la main
    const l =
      (manuel ? parCle.get(manuel) : undefined) ??
      referencesProduit(p).map((r) => parRef.get(r)).find(Boolean) ??
      parNom.get(normaliser(p.nom));
    if (l) resultat.set(p.id, l);
  }
  return resultat;
}

/** Ajoute à chaque produit sa quantité en magasin (champ enMagasin). */
export async function appliquerStockMagasin(produits: Produit[]): Promise<Produit[]> {
  const stock = await getStockMagasin();
  if (!stock.lignes.length) return produits;
  const liens = rapprocher(produits, stock);
  return produits.map((p) => {
    const l = liens.get(p.id);
    return l ? { ...p, enMagasin: Math.max(0, l.quantite) } : p;
  });
}

/** Une vente en ligne d'un article pris en magasin retire la quantité, en attendant le prochain export Tilko. */
export async function retirerDuMagasin(ventes: { produit: Produit; quantite: number }[]) {
  const aRetirer = ventes.filter((v) => (v.produit.enMagasin ?? 0) > 0);
  if (!aRetirer.length) return;
  await modifierJson<StockMagasin>(FICHIER, VIDE, (s) => {
    s.liens ??= {};
    const liens = rapprocher(aRetirer.map((v) => v.produit), s);
    for (const v of aRetirer) {
      const l = liens.get(v.produit.id);
      if (l) l.quantite = Math.max(0, l.quantite - v.quantite);
    }
  });
}

export async function enregistrerImport(lignes: LigneStock[], fichier: string) {
  await modifierJson<StockMagasin>(FICHIER, VIDE, (s) => {
    s.lignes = lignes;
    s.fichier = fichier;
    s.majLe = new Date().toISOString();
    s.liens ??= {};
  });
}

export async function lierProduit(produitId: string, cle: string | null) {
  await modifierJson<StockMagasin>(FICHIER, VIDE, (s) => {
    s.liens ??= {};
    if (cle === null) delete s.liens[produitId];
    else s.liens[produitId] = cle;
  });
}

/* ---------------- Lecture du fichier exporté ---------------- */
const COLONNES = {
  reference: ["reference", "ref", "sku", "code article", "code produit", "code", "id"],
  ean: ["ean", "ean13", "gtin", "code barre", "code barres", "codebarre", "upc"],
  libelle: ["nom", "designation", "libelle", "produit", "article", "intitule", "description", "nom du produit"],
  categorie: ["categorie", "famille", "rayon", "type"],
  quantite: ["quantite", "stock", "qte", "qty", "quantite en stock", "stock actuel", "stock disponible", "en stock", "disponible"],
};

function trouverColonne(entetes: string[], noms: string[]) {
  const n = entetes.map(normaliser);
  for (const nom of noms) {
    const i = n.indexOf(nom);
    if (i >= 0) return i;
  }
  for (const nom of noms) {
    const i = n.findIndex((e) => e.split(" ").includes(nom) || e.startsWith(nom));
    if (i >= 0) return i;
  }
  return -1;
}

/** Transforme un tableau (1re ligne = en-têtes) en lignes de stock. */
export function lignesDepuisTableau(tableau: string[][]): { lignes: LigneStock[]; erreur?: string; colonnes?: string } {
  const debut = tableau.findIndex((l) => l.filter((c) => c.trim()).length >= 2);
  if (debut < 0) return { lignes: [], erreur: "Le fichier est vide." };
  const entetes = tableau[debut];
  const iRef = trouverColonne(entetes, COLONNES.reference);
  const iEan = trouverColonne(entetes, COLONNES.ean);
  const iNom = trouverColonne(entetes, COLONNES.libelle);
  const iQte = trouverColonne(entetes, COLONNES.quantite);
  const iCat = trouverColonne(entetes, COLONNES.categorie);
  const vues = `Colonnes trouvées : ${entetes.filter(Boolean).join(", ")}.`;
  if (iQte < 0) return { lignes: [], erreur: `Aucune colonne de quantité (« Stock », « Quantité »…). ${vues}` };
  if (iNom < 0 && iRef < 0) return { lignes: [], erreur: `Aucune colonne de nom ou de référence. ${vues}` };

  const lignes: LigneStock[] = [];
  const cles = new Set<string>();
  for (const l of tableau.slice(debut + 1)) {
    const libelle = (l[iNom] ?? "").trim();
    const reference = iRef >= 0 ? (l[iRef] ?? "").trim() : "";
    const ean = iEan >= 0 ? (l[iEan] ?? "").trim() : "";
    const categorie = iCat >= 0 ? (l[iCat] ?? "").trim() : "";
    if (!libelle && !reference) continue;
    const q = Number(String(l[iQte] ?? "").replace(/\s/g, "").replace(",", "."));
    const quantite = Number.isFinite(q) ? Math.floor(q) : 0;
    let cle = normaliser(reference || ean || libelle);
    if (cles.has(cle)) {
      const existante = lignes.find((x) => x.cle === cle);
      if (existante) existante.quantite += quantite; // même article sur deux lignes : on additionne
      continue;
    }
    cles.add(cle);
    if (!cle) cle = `ligne ${lignes.length + 1}`;
    lignes.push({ cle, libelle: libelle || reference, ...(reference ? { reference } : {}), ...(ean ? { ean } : {}), ...(categorie ? { categorie } : {}), quantite });
  }
  if (!lignes.length) return { lignes, erreur: `Aucun article lu dans le fichier. ${vues}` };
  return { lignes, colonnes: [iRef, iEan, iNom, iQte].filter((i) => i >= 0).map((i) => entetes[i]).join(", ") };
}

/** Lit un CSV (séparateur ; , ou tabulation, guillemets, BOM). */
export function lireCsv(texte: string): string[][] {
  const t = texte.replace(/^﻿/, "");
  const premiere = t.split(/\r?\n/, 1)[0] ?? "";
  const sep = [";", "\t", ","].map((s) => [s, premiere.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const lignes: string[][] = [];
  let ligne: string[] = [];
  let cellule = "";
  let guillemets = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (guillemets) {
      if (c === '"' && t[i + 1] === '"') { cellule += '"'; i++; }
      else if (c === '"') guillemets = false;
      else cellule += c;
    } else if (c === '"') guillemets = true;
    else if (c === sep) { ligne.push(cellule); cellule = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      ligne.push(cellule); lignes.push(ligne); ligne = []; cellule = "";
    } else cellule += c;
  }
  if (cellule || ligne.length) { ligne.push(cellule); lignes.push(ligne); }
  return lignes;
}

/** Lit la première feuille d'un fichier Excel (.xlsx) sans dépendance : un .xlsx est un zip de fichiers XML. */
export function lireXlsx(octets: Buffer): string[][] {
  const fichiers = lireZip(octets);
  const xml = (nom: string) => fichiers.get(nom)?.toString("utf8");
  const decoder = (s: string) =>
    s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, "&");
  const partages = [...(xml("xl/sharedStrings.xml") ?? "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
    decoder([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join("")),
  );
  const nomFeuille = [...fichiers.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.slice(19)) - parseInt(b.slice(19)))[0];
  const feuille = nomFeuille ? xml(nomFeuille) : undefined;
  if (!feuille) throw new Error("Feuille introuvable dans le fichier Excel.");
  const colonne = (ref: string) => [...ref.replace(/\d+/g, "")].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  const lignes: string[][] = [];
  for (const r of feuille.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const ligne: string[] = [];
    for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = c[1];
      const ref = /\br="([A-Z]+\d+)"/.exec(attrs)?.[1];
      const type = /\bt="(\w+)"/.exec(attrs)?.[1];
      const contenu = c[2] ?? "";
      const v = /<v>([\s\S]*?)<\/v>/.exec(contenu)?.[1];
      let valeur = "";
      if (type === "s" && v != null) valeur = partages[Number(v)] ?? "";
      else if (type === "inlineStr") valeur = decoder([...contenu.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join(""));
      else if (v != null) valeur = decoder(v);
      ligne[ref ? colonne(ref) : ligne.length] = valeur;
    }
    lignes.push(Array.from(ligne, (x) => x ?? ""));
  }
  return lignes;
}

function lireZip(b: Buffer): Map<string, Buffer> {
  let fin = b.length - 22;
  while (fin >= 0 && b.readUInt32LE(fin) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error("Ce fichier n'est pas un Excel (.xlsx) valide.");
  const nb = b.readUInt16LE(fin + 10);
  let p = b.readUInt32LE(fin + 16);
  const fichiers = new Map<string, Buffer>();
  for (let i = 0; i < nb; i++) {
    const methode = b.readUInt16LE(p + 10);
    const taille = b.readUInt32LE(p + 20);
    const lNom = b.readUInt16LE(p + 28), lExtra = b.readUInt16LE(p + 30), lCom = b.readUInt16LE(p + 32);
    const local = b.readUInt32LE(p + 42);
    const nom = b.subarray(p + 46, p + 46 + lNom).toString("utf8");
    const debut = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28);
    const brut = b.subarray(debut, debut + taille);
    if (nom.endsWith(".xml")) fichiers.set(nom, methode === 8 ? zlib.inflateRawSync(brut) : Buffer.from(brut));
    p += 46 + lNom + lExtra + lCom;
  }
  return fichiers;
}

/* ---------------- Pièces de réparation ---------------- */
// Type de réparation reconnu dans le nom de la pièce (dans l'ordre : le plus précis d'abord)
const TYPES_PIECE: [string, RegExp][] = [
  ["lentille-camera", /\b(lentille|verre camera|cache camera)\b/],
  ["camera-avant", /\bcamera (avant|frontale|selfie)\b/],
  ["camera-arriere", /\bcamera (arriere|principale)\b/],
  ["vitre-arriere", /\b(vitre|verre|coque) arriere\b|\bback glass\b/],
  ["connecteur-charge", /\b(connecteur|port|nappe) (de )?charge\b|\bdock\b/],
  ["ecouteur-interne", /\becouteur interne\b|\bhaut parleur (interne|oreille)\b/],
  ["haut-parleur", /\bhaut parleur\b|\bbuzzer\b/],
  ["batterie", /\bbatter(ie|y)\b/],
  ["ecran", /\b(ecran|lcd|oled|display)\b/],
];

/**
 * Raison pour laquelle une ligne Tilko ne compte pas comme pièce prête à poser (null si elle compte).
 * Seules les colonnes nom, catégorie, référence et quantité sont gardées : jamais les prix d'achat de l'export.
 */
export function pieceEcartee(ligne: LigneStock): string | null {
  if (pasUnePiece(ligne)) return null;
  const n = ` ${normaliser(ligne.libelle)} `;
  const cat = normaliser(ligne.categorie ?? "");
  if (/\b(recuperee?s?|demontee?s?)\b/.test(cat) || /\b(demontee?|recuperee?)\b/.test(n)) return "pièce récupérée sur un téléphone";
  if (/\ba (tester|identifier|verifier)\b/.test(n)) return "à tester ou à identifier";
  if (/\b(hard oled|spark)\b/.test(n)) return "qualité non proposée (Hard OLED ou SPARK)";
  if (/\becran\b/.test(n) && /\bbolt\b/.test(n) && !/\b(soft oled|ltps|incell|lcd)\b/.test(n)) return "qualité d'écran non écrite dans le nom";
  return null;
}

/** Article qui n'est pas une pièce de réparation (outillage, consommable, accessoire, téléphone). */
function pasUnePiece(ligne: LigneStock) {
  const cat = normaliser(ligne.categorie ?? "");
  return /\b(outillage|consommables?|divers|coques?|cables?|protections?|occasion|accessoires?)\b/.test(cat) || /\b(adhesif|colle|tournevis|spatule|joint)\b/.test(normaliser(ligne.libelle));
}

/** Un nom qui couvre deux modèles (« iPhone 12/12 Pro », « 12-12 Pro ») : on le lit pour chacun. */
function variantesModele(n: string): string[] {
  const m = / iphone (\w+) \1 (pro max|pro|plus|max|mini) /.exec(n);
  if (!m) return [n];
  return [n.replace(m[0], ` iphone ${m[1]} `), n.replace(m[0], ` iphone ${m[1]} ${m[2]} `)];
}

/** Qualité de la pièce, lue dans son nom. Sans précision, une pièce en stock est la qualité standard (Essentiel). */
function qualitePiece(n: string): "essentiel" | "premium" | "origine" {
  if (/\b(origine|original|oem|service pack)\b/.test(n)) return "origine";
  if (/\b(soft oled|oled|premium|haute capacite)\b/.test(n) && !/\bhard oled\b/.test(n)) return "premium";
  return "essentiel";
}
const CLES_QUALITE: Record<string, string[]> = {
  essentiel: ["global essentiel", "qualite compatible"],
  premium: ["global premium", "qualite compatible"],
  origine: ["global origine", "qualite origine"],
};

export type TarifsPourPieces = { marques: { modeles: { id: string; nom: string; prix: Record<string, unknown> }[] }[] };
/** Une pièce en stock reconnue : modèle et réparation du simulateur, qualités couvertes. */
export type PieceReconnue = { ligne: LigneStock; modele: string; modeleId: string; reparation: string; qualites: string[] };

export function reconnaitrePieces(lignes: LigneStock[], tarifs: TarifsPourPieces): PieceReconnue[] {
  const modeles = tarifs.marques
    .flatMap((m) => m.modeles)
    .map((m) => ({ ...m, n: normaliser(m.nom).replace(/^samsung /, "") }))
    .sort((a, b) => b.n.length - a.n.length);
  const resultat: PieceReconnue[] = [];
  for (const ligne of lignes) {
    if (pasUnePiece(ligne) || pieceEcartee(ligne)) continue;
    const nom = ` ${normaliser(ligne.libelle).replace(/\bsamsung /g, "")} `;
    const type = TYPES_PIECE.find(([, re]) => re.test(nom))?.[0];
    if (!type) continue;
    const q = qualitePiece(nom);
    const vus = new Set<string>();
    for (const n of variantesModele(nom)) {
      const modele = modeles.find((m) => n.includes(` ${m.n} `));
      if (!modele || vus.has(modele.id) || modele.prix[type] === undefined) continue;
      vus.add(modele.id);
      const prix = modele.prix[type];
      const qualites = prix && typeof prix === "object" ? Object.keys(prix).filter((k) => CLES_QUALITE[q].includes(normaliser(k))) : [""];
      resultat.push({ ligne, modele: modele.nom, modeleId: modele.id, reparation: type, qualites });
    }
  }
  return resultat;
}

/**
 * Pièces disponibles pour le simulateur : clé « idModèle|idRéparation » → qualités en stock ("" = réparation sans choix de qualité).
 * null si aucun stock n'a encore été importé (le simulateur n'affiche alors rien sur la disponibilité).
 */
export async function getPiecesEnStock(tarifs: TarifsPourPieces): Promise<Record<string, string[]> | null> {
  const stock = await getStockMagasin();
  if (!stock.majLe) return null;
  const dispo: Record<string, string[]> = {};
  for (const p of reconnaitrePieces(stock.lignes.filter((l) => l.quantite > 0), tarifs)) {
    const cle = `${p.modeleId}|${p.reparation}`;
    dispo[cle] = [...new Set([...(dispo[cle] ?? []), ...p.qualites])];
  }
  return dispo;
}
