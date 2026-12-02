import donnees from "../../data/hydrogel-modeles.json";
import type { ModeleTarif, Tarifs } from "./types";

/** Un modèle de téléphone connu du site (liste hydrogel + grille de réparation). */
export type ModeleIndex = { slug: string; nom: string; reparation: boolean };
export type MarqueIndex = { id: string; nom: string; modeles: ModeleIndex[] };

const MARQUES = donnees.marques as { id: string; nom: string; modeles: string[] }[];

/** « Galaxy S20+ » → « galaxy-s20-plus » */
export function slugifier(texte: string): string {
  return texte
    .replace(/\+/g, " plus")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Adresse d'un modèle : la marque devant, sauf Apple et les noms qui la contiennent déjà. */
export function slugModele(marqueId: string, nom: string): string {
  const base = slugifier(nom);
  return marqueId === "apple" || base.startsWith(marqueId) ? base : `${marqueId}-${base}`;
}

/** Toutes les marques et leurs modèles : ceux de la liste hydrogel, plus ceux de la grille de réparation. */
export function indexModeles(tarifs: Tarifs): MarqueIndex[] {
  return MARQUES.filter((m) => m.modeles.length > 0).map((m) => {
    const tarifsMarque = tarifs.marques.find((t) => t.id === m.id)?.modeles ?? [];
    const avecPrix = new Set(tarifsMarque.map((t) => slugifier(t.nom)));
    const connus = new Set(m.modeles.map((n) => slugifier(n)));
    const noms = [...m.modeles, ...tarifsMarque.filter((t) => !connus.has(slugifier(t.nom))).map((t) => t.nom).reverse()];
    return {
      id: m.id,
      nom: m.nom,
      modeles: noms.map((nom) => ({ slug: slugModele(m.id, nom), nom, reparation: avecPrix.has(slugifier(nom)) })),
    };
  });
}

/** Retrouve un modèle par son adresse, avec sa marque et ses prix de réparation s'ils existent. */
export function trouverModele(tarifs: Tarifs, slug: string): { marque: MarqueIndex; modele: ModeleIndex; tarif?: ModeleTarif } | undefined {
  for (const marque of indexModeles(tarifs)) {
    const modele = marque.modeles.find((x) => x.slug === slug);
    if (modele) {
      const tarif = tarifs.marques.find((t) => t.id === marque.id)?.modeles.find((t) => slugifier(t.nom) === slugifier(modele.nom));
      return { marque, modele, tarif };
    }
  }
  return undefined;
}
