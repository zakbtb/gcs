"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  adminConfigure, exigerAdmin, fermerSession, ouvrirSession, tropDeTentatives, verifierMotDePasse,
} from "@/lib/admin-auth";
import { enregistrerProduit, getCatalogue, supprimerProduit } from "@/lib/produits";
import { changerStatut, LIBELLES_STATUT, noterHistorique } from "@/lib/commandes";
import { envoyerAvisStatut } from "@/lib/emails";
import { marquerLu, supprimerMessage } from "@/lib/messages";
import { changerCreneauSansRdv, changerJourFerme, marquerPieceCommandee } from "@/lib/rdv";
import { accepterRetrait, envoyerLien, paiementRecu, refuserReservation } from "@/lib/reservations";
import { enregistrerImport, lierProduit, lignesDepuisTableau, lireCsv, lireXlsx } from "@/lib/stock-magasin";
import type { OptionProduit, Produit, StatutCommande, Variante } from "@/lib/types";

/* ---------------- Connexion ---------------- */
export async function connexion(_: unknown, fd: FormData): Promise<{ erreur?: string }> {
  if (!adminConfigure()) return { erreur: "Admin non configuré : définissez ADMIN_PASSWORD et ADMIN_SECRET dans .env.local." };
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
  if (tropDeTentatives(ip)) return { erreur: "Trop de tentatives. Réessayez dans 15 minutes." };
  if (!verifierMotDePasse(String(fd.get("motDePasse") ?? ""), ip)) return { erreur: "Mot de passe incorrect." };
  await ouvrirSession();
  redirect("/admin");
}

export async function deconnexion() {
  await fermerSession();
  redirect("/admin/connexion");
}

/* ---------------- Produits ---------------- */
const slugifier = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

const liste = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split(/\n|,/)
    .map((x) => x.trim())
    .filter(Boolean);

export async function sauverProduit(_: unknown, fd: FormData): Promise<{ erreur?: string }> {
  await exigerAdmin();
  const ancienId = String(fd.get("ancienId") ?? "") || undefined;
  const nom = String(fd.get("nom") ?? "").trim();
  const prix = Number(String(fd.get("prix") ?? "").replace(",", "."));
  const prixBarreBrut = String(fd.get("prixBarre") ?? "").replace(",", ".").trim();
  const categorie = String(fd.get("categorie") ?? "");
  if (nom.length < 2) return { erreur: "Le nom est obligatoire." };
  if (!Number.isFinite(prix) || prix <= 0) return { erreur: "Le prix doit être un nombre positif (ex. 19.90)." };

  const id = ancienId ?? (slugifier(String(fd.get("slug") || nom)) || `produit-${Date.now()}`);
  const { produits, categories } = await getCatalogue();
  if (!categories.some((c) => c.id === categorie)) return { erreur: "Catégorie invalide." };
  if (!ancienId && produits.some((p) => p.id === id)) return { erreur: `Un produit avec l'identifiant « ${id} » existe déjà : changez le nom.` };

  // Caractéristiques : une par ligne au format « Clé : valeur »
  const caracteristiques: Record<string, string> = {};
  for (const l of String(fd.get("caracteristiques") ?? "").split("\n")) {
    const [k, ...v] = l.split(":");
    if (k?.trim() && v.join(":").trim()) caracteristiques[k.trim()] = v.join(":").trim();
  }

  // Options → variantes (une variante par combinaison couleur × modèle)
  const options: OptionProduit[] = [];
  const couleurs = liste(fd.get("couleurs"));
  const modeles = liste(fd.get("modeles"));
  if (couleurs.length) options.push({ nom: "Couleur", valeurs: couleurs });
  if (modeles.length) options.push({ nom: "Modèle", valeurs: modeles });
  const images = liste(fd.get("images"));

  const ancien = produits.find((p) => p.id === ancienId);
  let variantes: Variante[] = [];
  if (options.length) {
    const combos = options.reduce<Record<string, string>[]>(
      (acc, o) => acc.flatMap((a) => o.valeurs.map((v) => ({ ...a, [o.nom]: v }))),
      [{}],
    );
    const stockDefaut = Math.max(0, Math.floor(Number(fd.get("stock") ?? 0)));
    variantes = combos.map((opts) => {
      const existante = ancien?.variantes.find((v) => Object.entries(opts).every(([k, val]) => v.options[k] === val));
      const vid = existante?.id ?? slugifier(Object.values(opts).join("-"));
      const champStock = fd.get(`stock_${vid}`);
      const ci = couleurs.indexOf(opts["Couleur"] ?? "");
      return {
        id: vid,
        options: opts,
        stock: champStock != null && champStock !== "" ? Math.max(0, Math.floor(Number(champStock))) : existante?.stock ?? stockDefaut,
        ...(existante?.prix ? { prix: existante.prix } : {}),
        ...(ci >= 0 && images.length ? { image: images[Math.min(ci, images.length - 1)] } : {}),
      };
    });
  }

  const compat = liste(fd.get("compatibilite"));
  const produit: Produit = {
    id,
    slug: id,
    nom,
    categorie,
    marque: String(fd.get("marque") ?? "").trim() || "GCS",
    prix: Math.round(prix * 100) / 100,
    ...(prixBarreBrut && Number(prixBarreBrut) > prix ? { prixBarre: Math.round(Number(prixBarreBrut) * 100) / 100 } : {}),
    description: String(fd.get("description") ?? "").trim(),
    descriptionLongue: String(fd.get("descriptionLongue") ?? "").trim(),
    images: images.length ? images : ["/images/produits/chargeur-usb-c-20w-1.svg"],
    compatibilite: compat.length ? compat : ancien?.appareil ? [] : ["Universel"],
    caracteristiques,
    options,
    variantes,
    ...(options.length ? {} : { stock: Math.max(0, Math.floor(Number(fd.get("stock") ?? 0))) }),
    misEnAvant: fd.get("misEnAvant") === "on",
    // Champs des appareils sur commande (importés depuis le catalogue fournisseur) : conservés tels quels
    ...(ancien?.surCommande ? { surCommande: true } : {}),
    ...(ancien?.appareil ? { appareil: ancien.appareil } : {}),
    ...(ancien?.accessoire ? { accessoire: ancien.accessoire } : {}),
    // Produit ajouté à la main dans l'admin : gardé quand le catalogue est réimporté
    ...(!ancien || ancien.manuel ? { manuel: true } : {}),
    actif: fd.get("actif") === "on",
  };
  await enregistrerProduit(produit, ancienId);
  revalidatePath("/", "layout");
  redirect(`/admin/produits?ok=${encodeURIComponent(produit.nom)}`);
}

export async function effacerProduit(fd: FormData) {
  await exigerAdmin();
  await supprimerProduit(String(fd.get("id")));
  revalidatePath("/", "layout");
  redirect("/admin/produits");
}

/* ---------------- Commandes ---------------- */
export async function majStatutCommande(fd: FormData) {
  await exigerAdmin();
  const id = String(fd.get("id"));
  const statut = String(fd.get("statut")) as StatutCommande;
  if (!(statut in LIBELLES_STATUT)) return;
  const numeroSuivi = String(fd.get("suivi") ?? "").replace(/\s+/g, "").slice(0, 40) || undefined;
  const c = await changerStatut(id, statut, String(fd.get("note") ?? "").trim() || undefined, statut === "expediee" ? numeroSuivi : undefined);
  if (c && fd.get("prevenir") === "1") {
    try {
      if (await envoyerAvisStatut(c)) await noterHistorique(c.id, "e-mail envoyé au client");
    } catch (e) {
      console.error("[admin] e-mail de statut non envoyé", e);
    }
  }
  revalidatePath(`/admin/commandes/${id}`);
}

/* ---------------- Réservations d'articles ---------------- */
export async function actionReservation(fd: FormData) {
  await exigerAdmin();
  const id = String(fd.get("id"));
  const action = String(fd.get("action"));
  try {
    if (action === "lien") {
      const lien = String(fd.get("lien") ?? "").trim();
      if (!/^https:\/\/\S+$/i.test(lien) || lien.length > 500) return;
      await envoyerLien(id, lien);
    } else if (action === "retrait") await accepterRetrait(id);
    else if (action === "paye") await paiementRecu(id, String(fd.get("reference") ?? "").trim().slice(0, 120) || undefined);
    else if (action === "refuser") await refuserReservation(id, String(fd.get("motif") ?? "").trim().slice(0, 200) || undefined);
  } catch (e) {
    console.error("[admin] réservation", action, e);
  }
  revalidatePath(`/admin/commandes/${id}`);
  revalidatePath("/admin");
}

/* ---------------- Messages ---------------- */
export async function basculerLu(fd: FormData) {
  await exigerAdmin();
  await marquerLu(String(fd.get("id")), fd.get("lu") === "1");
  revalidatePath("/admin/messages");
}

export async function effacerMessage(fd: FormData) {
  await exigerAdmin();
  await supprimerMessage(String(fd.get("id")));
  revalidatePath("/admin/messages");
}

/* ---------------- Stock magasin (export Tilko) ---------------- */
export async function importerStockTilko(_: unknown, fd: FormData): Promise<{ erreur?: string; ok?: string }> {
  await exigerAdmin();
  const fichier = fd.get("fichier");
  if (!(fichier instanceof File) || fichier.size === 0) return { erreur: "Choisissez le fichier exporté depuis Tilko." };
  if (fichier.size > 10 * 1024 * 1024) return { erreur: "Fichier trop lourd (10 Mo maximum)." };
  const octets = Buffer.from(await fichier.arrayBuffer());
  let tableau: string[][];
  try {
    const excel = octets.subarray(0, 2).toString("latin1") === "PK";
    if (!excel && /\.xls$/i.test(fichier.name)) return { erreur: "Ancien format Excel (.xls) : enregistrez-le en .xlsx ou en CSV, puis réessayez." };
    tableau = excel ? lireXlsx(octets) : lireCsv(octets.toString("utf8"));
  } catch (e) {
    return { erreur: (e as Error).message || "Fichier illisible." };
  }
  const { lignes, erreur, colonnes } = lignesDepuisTableau(tableau);
  if (erreur) return { erreur };
  await enregistrerImport(lignes, fichier.name);
  revalidatePath("/", "layout");
  const enStock = lignes.filter((l) => l.quantite > 0).length;
  return { ok: `${lignes.length} articles lus (${enStock} en stock). Colonnes utilisées : ${colonnes}.` };
}

export async function lierStockTilko(fd: FormData) {
  await exigerAdmin();
  let produitId = String(fd.get("produitId") ?? "");
  const nom = String(fd.get("produitNom") ?? "").trim();
  if (!produitId && nom) produitId = (await getCatalogue()).produits.find((p) => p.nom === nom)?.id ?? "";
  const cle = fd.get("cle");
  if (!produitId) return;
  // "auto" = laisser le site trouver ; "" = ce produit n'est pas en magasin ; sinon la ligne Tilko choisie
  await lierProduit(produitId, cle === "auto" || cle == null ? null : String(cle));
  revalidatePath("/", "layout");
}

/* ---------------- Rendez-vous : jours fermés ---------------- */
export async function basculerJourFerme(fd: FormData) {
  await exigerAdmin();
  const date = String(fd.get("date") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  await changerJourFerme(date, fd.get("ferme") === "1");
  revalidatePath("/admin/rendez-vous");
  revalidatePath("/rendez-vous");
}

/** Garde ou libère un créneau pour les clients sans rendez-vous. */
export async function basculerCreneauSansRdv(fd: FormData) {
  await exigerAdmin();
  const date = String(fd.get("date") ?? "");
  const heure = String(fd.get("heure") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(heure)) return;
  await changerCreneauSansRdv(`${date}T${heure}`, fd.get("garde") === "1");
  revalidatePath("/admin/rendez-vous");
  revalidatePath("/rendez-vous");
}

/** Pièce d'un rendez-vous commandée chez le fournisseur. */
export async function pieceCommandee(fd: FormData) {
  await exigerAdmin();
  const id = String(fd.get("id"));
  await marquerPieceCommandee(id);
  revalidatePath(`/admin/commandes/${id}`);
  revalidatePath("/admin/rendez-vous");
}
