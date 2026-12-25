import "server-only";
import { hydrogel } from "@/config/entreprise";
import type { LignePanier } from "./types";

/**
 * Protection hydrogel commandée sur le site : découpée sur mesure et posée en boutique.
 * Une ligne se note { produitId: "hydrogel-<type>", varianteId: "<marque> · <modèle>" } dans le panier.
 * Le prix est TOUJOURS celui de la config (côté serveur) ; pas de stock à décompter.
 */
export const PREFIXE_HYDROGEL = "hydrogel-";
export const estLigneHydrogel = (produitId: string) => produitId.startsWith(PREFIXE_HYDROGEL);
export const STOCK_HYDROGEL = 10; // quantité maximale par modèle dans un panier

export function evaluerLigneHydrogel(ligne: LignePanier) {
  const type = hydrogel.types.find((t) => `${PREFIXE_HYDROGEL}${t.id}` === ligne.produitId);
  const modele = (ligne.varianteId ?? "").replace(/\s+/g, " ").trim();
  if (!type || modele.length < 2) return null;
  return { type, modele };
}
