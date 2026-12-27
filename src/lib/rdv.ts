import "server-only";
import { boutique, entreprise } from "@/config/entreprise";
import { arrondi } from "./format";
import { getTarifs } from "./tarifs";
import { getPiecesEnStock } from "./stock-magasin";
import { idAleatoire, jeton, lireJson, modifierJson } from "./store";
import type { Commande } from "./types";
import { dateRdv, dureeMinutes, heuresPossibles, type JourPlanning, type Occupation } from "./rdv-format";

/**
 * Rendez-vous de réparation : créneaux calculés depuis les horaires d'ouverture, réservés et payés
 * (en entier ou un acompte) sur le site. Un rendez-vous est une commande sans article (champ rdv).
 */
const FICHIER = "commandes.json";
const cfg = boutique.rendezVous;
export const PRODUIT_RDV = "rdv-reparation";

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Date et heure actuelles à Montpellier. */
function maintenantParis() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  return { jour: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}
function ajouterJours(ymd: string, n: number) {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const jourSemaine = (ymd: string) => new Date(`${ymd}T12:00:00Z`).getUTCDay();

/** Un rendez-vous occupe son créneau s'il est payé, ou en cours de paiement depuis moins de reserveMinutes. */
function occupe(c: Commande) {
  if (!c.rdv || c.statut === "annulee") return false;
  if (c.statut === "en_attente_paiement" || c.statut === "paiement_refuse") return Date.now() - Date.parse(c.creeLe) < cfg.reserveMinutes * 60_000;
  return true;
}

/** Jours où la boutique ne prend pas de rendez-vous (fériés, congés), réglés dans /admin/rendez-vous. */
const FICHIER_FERMES = "jours-fermes.json";
export async function getJoursFermes(): Promise<string[]> {
  return (await lireJson<string[]>(FICHIER_FERMES, [])).sort();
}
export async function changerJourFerme(date: string, ferme: boolean) {
  await modifierJson<string[]>(FICHIER_FERMES, [], (liste) => {
    const i = liste.indexOf(date);
    if (ferme && i < 0) liste.push(date);
    if (!ferme && i >= 0) liste.splice(i, 1);
  });
}

export type Planning = { jours: JourPlanning[]; occupations: Occupation[] };

/** Jours ouverts des prochaines semaines et heures déjà prises, pour calculer les créneaux libres d'une réparation. */
export async function getPlanning(): Promise<Planning> {
  const [commandes, fermes] = await Promise.all([lireJson<Commande[]>(FICHIER, []), getJoursFermes()]);
  const occupations: Occupation[] = commandes.filter(occupe).map((c) => {
    const [date, h] = c.rdv!.debut.split("T");
    const debut = minutes(h);
    return { date, debut, fin: debut + (c.rdv!.dureeMinutes ?? cfg.pasMinutes * 2) };
  });
  const { jour: aujourdhui, min: maintenant } = maintenantParis();
  const jours: JourPlanning[] = [];
  for (let i = 0; i < cfg.joursAffiches; i++) {
    const date = ajouterJours(aujourdhui, i);
    const plages = (entreprise.horaires.find((x) => x.jour === jourSemaine(date))?.plages ?? []).map(([a, b]) => [minutes(a), minutes(b)] as [number, number]);
    if (!plages.length || fermes.includes(date)) continue;
    const libelle = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
    jours.push({ date, libelle: i === 0 ? `Aujourd'hui, ${libelle}` : i === 1 ? `Demain, ${libelle}` : libelle, plages, debutMin: i === 0 ? maintenant + cfg.delaiMinimumMinutes : 0 });
  }
  return { jours, occupations };
}

export function creneauLibre(p: Planning, date: string, heure: string, duree: number) {
  const jour = p.jours.find((j) => j.date === date);
  return Boolean(jour && heuresPossibles(jour, p.occupations, duree, cfg.pasMinutes, cfg.parCreneau).find((c) => c.heure === heure)?.libre);
}

/** Forfait de main-d'œuvre connu pour cette réparation (undefined sinon). */
function forfaitMainOeuvre(reparationId: string, modeleNom: string): number | undefined {
  const a = cfg.acompte;
  const generation = Number(/iPhone (\d+)/.exec(modeleNom)?.[1] ?? 0);
  return reparationId === "ecran" && generation >= 15 ? a.forfaitEcranDepuisIphone15 : a.forfaits[reparationId];
}

/**
 * Remise du code promo : null si le code n'existe pas ou n'est plus valable,
 * 0 si la réparation n'a pas de forfait connu, sinon le montant (arrondi aux 5 € au-dessus).
 */
export function remiseCodePromo(code: string, reparationId: string, modeleNom: string, maintenant = new Date()): number | null {
  const p = cfg.codePromo;
  if (!p || code.trim().toUpperCase() !== p.code) return null;
  const t = maintenant.getTime();
  if (t < Date.parse(p.debut) || t > Date.parse(p.fin)) return null;
  const forfait = forfaitMainOeuvre(reparationId, modeleNom);
  if (forfait == null) return 0;
  return Math.ceil((forfait * p.pourcent) / 100 / p.arrondi) * p.arrondi;
}

/** Acompte : prix moins le forfait de main-d'œuvre (la pièce), arrondi à la dizaine au-dessus, jamais plus que le prix. */
export function montantAcompte(total: number, reparationId: string, modeleNom: string) {
  const a = cfg.acompte;
  const forfait = forfaitMainOeuvre(reparationId, modeleNom);
  const base = forfait != null ? total - forfait : (total * a.pourcentageSinon) / 100;
  const acompte = Math.ceil(Math.max(base, 1) / a.arrondi) * a.arrondi;
  return arrondi(Math.min(total, acompte));
}

/** Prix d'une réparation, recalculé côté serveur depuis la grille (jamais celui envoyé par le navigateur). */
export async function prixReparation(modeleId: string, reparationId: string, qualite?: string) {
  const tarifs = await getTarifs();
  const marque = tarifs.marques.find((mq) => mq.modeles.some((m) => m.id === modeleId));
  const modele = marque?.modeles.find((m) => m.id === modeleId);
  const rep = tarifs.reparations[reparationId];
  const p = modele?.prix[reparationId];
  if (!modele || !rep || p == null) return undefined;
  const qualites = typeof p === "object" ? Object.keys(p) : [];
  const q = qualites.length ? (qualite && qualites.includes(qualite) ? qualite : qualites[0]) : undefined;
  const prix = typeof p === "number" ? p : p[q!];
  const pieces = await getPiecesEnStock(tarifs);
  const pieceEnStock = pieces ? (pieces[`${modele.id}|${reparationId}`] ?? []).includes(q ?? "") : undefined;
  return { modele, rep, qualite: q, prix, pieceEnStock, duree: dureeRdv(marque!.id, reparationId, rep.duree) };
}

/** Temps bloqué : grille iPhone ou Android de la direction, sinon la « durée » affichée dans les tarifs. */
export function dureeRdv(marqueId: string, reparationId: string, dureeAffichee: string) {
  const grille = marqueId === "apple" ? cfg.durees : cfg.dureesAndroid;
  return grille[reparationId] ?? dureeMinutes(dureeAffichee, cfg.dureeDepotMinutes);
}

export type DonneesRdv = {
  modeleId: string;
  reparationId: string;
  qualite?: string;
  date: string;
  heure: string;
  mode: "total" | "acompte";
  codePromo?: string;
  client: Commande["client"];
  note?: string;
  fournisseur: "stripe" | "demo" | "boutique";
};

export async function creerRdv(d: DonneesRdv) {
  const r = await prixReparation(d.modeleId, d.reparationId, d.qualite);
  if (!r) return { ok: false as const, erreur: "Cette réparation n'est pas disponible en ligne : appelez-nous pour un devis." };
  const debut = `${d.date}T${d.heure}`;
  if (!creneauLibre(await getPlanning(), d.date, d.heure, r.duree)) return { ok: false as const, erreur: "Ce créneau vient d'être pris ou n'est plus disponible : choisissez-en un autre." };

  const maintenant = new Date();
  let remise = 0;
  if (d.codePromo) {
    const x = remiseCodePromo(d.codePromo, d.reparationId, r.modele.nom, maintenant);
    if (x == null) return { ok: false as const, erreur: "Ce code promo n'est pas valable." };
    if (x === 0) return { ok: false as const, erreur: "Ce code promo ne s'applique pas à cette réparation." };
    remise = Math.min(x, r.prix);
  }
  const total = arrondi(r.prix - remise);
  const nom = `${r.rep.nom} ${r.modele.nom}`;
  const commande: Commande = {
    id: `GCS-${maintenant.toISOString().slice(2, 10).replace(/-/g, "")}-${idAleatoire(4)}`,
    token: jeton(),
    creeLe: maintenant.toISOString(),
    majLe: maintenant.toISOString(),
    statut: d.fournisseur === "boutique" ? "reservee" : "en_attente_paiement",
    client: d.client,
    livraison: { mode: "retrait" },
    note: d.note,
    lignes: [{
      produitId: PRODUIT_RDV,
      nom: `Réparation : ${nom}`,
      variante: [r.qualite, `RDV ${dateRdv(debut)}`, remise ? `code ${cfg.codePromo.code} : -${remise} €` : ""].filter(Boolean).join(" · "),
      image: "/marque/gcs-symbole-couleur.svg",
      prixUnitaire: total,
      quantite: 1,
      total,
    }],
    sousTotal: total,
    fraisLivraison: 0,
    total,
    ...(d.fournisseur === "boutique" ? { aPayerEnLigne: 0 } : d.mode === "acompte" ? { aPayerEnLigne: Math.min(total, montantAcompte(r.prix, d.reparationId, r.modele.nom)) } : {}),
    rdv: {
      debut, dureeMinutes: r.duree, modele: r.modele.nom, modeleId: r.modele.id, reparation: r.rep.nom, reparationId: d.reparationId,
      ...(r.qualite ? { qualite: r.qualite } : {}), ...(r.pieceEnStock !== undefined ? { pieceEnStock: r.pieceEnStock } : {}), mode: d.mode,
    },
    paiement: { fournisseur: d.fournisseur },
    historique: [{ date: maintenant.toISOString(), statut: d.fournisseur === "boutique" ? "reservee" : "en_attente_paiement" }],
  };
  // Dernière vérification sous verrou : deux clients ne peuvent pas prendre la dernière place du même créneau
  const ok = await modifierJson<Commande[], boolean>(FICHIER, [], (liste) => {
    const occupations = liste.filter(occupe).map((c) => {
      const [date, h] = c.rdv!.debut.split("T");
      return { date, debut: minutes(h), fin: minutes(h) + (c.rdv!.dureeMinutes ?? cfg.pasMinutes * 2) };
    });
    const jour = { date: d.date, libelle: "", plages: [[minutes(d.heure), minutes(d.heure) + r.duree]] as [number, number][], debutMin: 0 };
    if (!heuresPossibles(jour, occupations, r.duree, cfg.pasMinutes, cfg.parCreneau)[0]?.libre) return false;
    liste.push(commande);
    return true;
  });
  if (!ok) return { ok: false as const, erreur: "Ce créneau vient d'être pris : choisissez-en un autre." };
  return { ok: true as const, commande };
}
