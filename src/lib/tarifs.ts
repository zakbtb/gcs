import "server-only";
import { lireJson } from "./store";
import type { Tarifs } from "./types";

/**
 * Réparations que GCS ne fait pas, retirées de la grille quel que soit le fichier de prix :
 * vitre arrière des iPhone collés qui demandent une machine laser (iPhone 8 à 13, SE, 14 Pro et 14 Pro Max).
 * Direction, 25/12/2026 : « on ne fait pas les vitres arrière sur les modèles où il faut la machine laser ».
 */
const NON_PROPOSEES: [RegExp, string][] = [
  [/^iPhone (8|8 Plus|X|XR|XS|XS Max|SE \(20\d\d\)|1[123]( mini| Pro| Pro Max)?|14 Pro( Max)?)$/, "vitre-arriere"],
];

/** Lit data/tarifs-reparation.json à chaque requête : vos changements de prix sont visibles immédiatement. */
export async function getTarifs(): Promise<Tarifs> {
  const t = await lireJson<Tarifs>("tarifs-reparation.json", { devise: "EUR", reparations: {}, marques: [] });
  for (const marque of t.marques) {
    for (const m of marque.modeles) {
      for (const [re, rep] of NON_PROPOSEES) if (re.test(m.nom)) delete m.prix[rep];
    }
  }
  return t;
}
