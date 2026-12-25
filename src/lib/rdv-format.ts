import { arrondi } from "./format";
import type { Commande } from "./types";

/** « samedi 27 décembre à 10h30 » */
export function dateRdv(debut: string) {
  const [date, heure] = debut.split("T");
  const jour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
  return `${jour} à ${heure.replace(":", "h")}`;
}

/** Montant à payer en ligne (acompte ou total) et reste à payer en boutique. */
export function montantsRdv(c: Commande) {
  const enLigne = c.aPayerEnLigne ?? c.total;
  return { enLigne, enBoutique: arrondi(c.total - enLigne) };
}

/** Minutes bloquées pour une réparation, d'après sa durée affichée (« 30 à 45 min » → 45, « 1 à 2 h » → 120). */
export function dureeMinutes(duree: string, depot = 30) {
  const nombres = [...duree.matchAll(/\d+/g)].map((m) => Number(m[0]));
  const max = Math.max(0, ...nombres) * (/\bh\b/.test(duree) ? 60 : 1);
  if (!max) return depot;
  return max > 180 ? depot : max;
}

export type JourPlanning = { date: string; libelle: string; plages: [number, number][]; debutMin: number };
export type Occupation = { date: string; debut: number; fin: number };

/** Heures de début possibles un jour donné pour une réparation de `duree` minutes. */
export function heuresPossibles(jour: JourPlanning, occupations: Occupation[], duree: number, pas: number, capacite: number) {
  const occ = occupations.filter((o) => o.date === jour.date);
  const res: { heure: string; libre: boolean }[] = [];
  for (const [a, b] of jour.plages) {
    for (let m = a; m + duree <= b; m += pas) {
      if (m < jour.debutMin) continue;
      let libre = true;
      for (let t = m; t < m + duree && libre; t += pas) {
        if (occ.filter((o) => o.debut <= t && t < o.fin).length >= capacite) libre = false;
      }
      res.push({ heure: `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`, libre });
    }
  }
  return res;
}
