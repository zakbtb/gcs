import type { Produit } from "./types";

/** Noms affichés pour les marques connues ; une nouvelle marque crée toute seule sa catégorie, à son nom. */
const NOMS: Record<string, string> = { apple: "iPhone", google: "Google Pixel", samsung: "Samsung", xiaomi: "Xiaomi" };

const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Catégorie « marque » d'un téléphone (iPhone, Samsung, Google Pixel, Xiaomi…). */
export function familleTelephone(p: Pick<Produit, "marque" | "nom">): { id: string; nom: string } {
  const marque = (p.marque || p.nom.split(" ")[0] || "Autres").trim();
  const id = slug(marque) || "autres";
  return { id: id === "apple" ? "iphone" : id === "google" ? "google-pixel" : id, nom: NOMS[id] ?? marque };
}

/** Catégories de marque présentes dans une liste (une marque sans téléphone n'apparaît pas). */
export function famillesPresentes(produits: Pick<Produit, "marque" | "nom">[]) {
  const vues = new Map<string, string>();
  for (const p of produits) {
    const f = familleTelephone(p);
    if (!vues.has(f.id)) vues.set(f.id, f.nom);
  }
  return [...vues].map(([id, nom]) => ({ id, nom })).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
}
