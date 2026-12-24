import "server-only";
import { offreTelephone } from "@/config/entreprise";
import type { LignePanier, Produit } from "./types";

/**
 * Offre « avec un téléphone » : coque, hydrogel et anti-espion à prix réduit, une fois par téléphone.
 * Une ligne d'offre se note { produitId: "offre-…", varianteId: <id du téléphone> } dans le panier.
 * Le prix est TOUJOURS recalculé ici, côté serveur : sans le téléphone dans le panier, la ligne est retirée.
 */

export type ArticleOffre = { id: string; nom: string; detail: string; prix: number; prixNormal?: number };
export type OffrePourTelephone = { telephoneId: string; slug: string; image?: string; modele: string; articles: ArticleOffre[] };

export const estLigneOffre = (produitId: string) => produitId.startsWith("offre-");

function estTelephone(p: Produit | undefined): p is Produit & { appareil: NonNullable<Produit["appareil"]> } {
  return Boolean(p?.actif && p.appareil && p.categorie === "smartphones");
}

function prixNormalCoque(modele: string): number | null {
  return offreTelephone.coques.find((c) => c.modeles.test(modele))?.prix ?? null;
}

/** Les articles proposés pour un téléphone (prix de l'offre jamais au-dessus du prix normal). */
export function articlesPourModele(modele: string): ArticleOffre[] {
  if (!offreTelephone.actif) return [];
  return offreTelephone.articles.flatMap((a) => {
    if (a.id === "offre-coque") {
      const normal = prixNormalCoque(modele);
      if (normal == null) return [];
      return [{ ...a, nom: `${a.nom} ${modele}`, prix: Math.min(a.prix, normal), prixNormal: normal > a.prix ? normal : undefined }];
    }
    return [{ ...a, prixNormal: a.prixNormal && a.prixNormal > a.prix ? a.prixNormal : undefined }];
  });
}

/** Offres à proposer pour les téléphones présents dans le panier. */
export function offresDuPanier(panier: LignePanier[], produits: Produit[]): OffrePourTelephone[] {
  const vus = new Set<string>();
  return panier.flatMap((l) => {
    const p = produits.find((x) => x.id === l.produitId);
    if (!estTelephone(p) || vus.has(p.id)) return [];
    vus.add(p.id);
    const articles = articlesPourModele(p.appareil.modele);
    return articles.length ? [{ telephoneId: p.id, slug: p.slug, image: p.images[0], modele: p.appareil.modele, articles }] : [];
  });
}

/**
 * Prix d'une ligne d'offre : null si elle n'est pas valable (téléphone absent, article inconnu).
 * La quantité ne dépasse jamais le nombre de téléphones de ce modèle dans le panier.
 */
export function evaluerLigneOffre(ligne: LignePanier, panier: LignePanier[], produits: Produit[]) {
  const telephone = produits.find((x) => x.id === ligne.varianteId);
  if (!estTelephone(telephone)) return null;
  const qteTelephones = panier.filter((l) => l.produitId === telephone.id).reduce((s, l) => s + l.quantite, 0);
  if (qteTelephones <= 0) return null;
  const article = articlesPourModele(telephone.appareil.modele).find((a) => a.id === ligne.produitId);
  if (!article) return null;
  return { article, telephone, quantiteMax: qteTelephones };
}
