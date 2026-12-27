import "server-only";
import { entreprise } from "@/config/entreprise";
import { getCommandes } from "./commandes";
import { adresseAdmin } from "./mail";
import type { Commande } from "./types";

/**
 * Dernières vraies réservations faites sur le site, pour le bandeau de l'accueil.
 * Jamais de nom ni de donnée du client : seulement ce qui est réservé et quand.
 * Exclues : annulées, mode démo, paiements non aboutis, commandes d'essai (nom « test »/« essai », adresses de la boutique).
 */
const ESSAI = /\b(test|essai|demo|démo)\b/i;

function estEssai(c: Commande) {
  const boutique = [entreprise.email, adresseAdmin()].filter(Boolean).map((x) => String(x).toLowerCase());
  return (
    c.paiement.fournisseur === "demo" ||
    ESSAI.test(`${c.client.prenom} ${c.client.nom}`) ||
    boutique.includes(c.client.email.toLowerCase())
  );
}

const valide = (c: Commande) => !["annulee", "en_attente_paiement", "paiement_refuse"].includes(c.statut);

function libelle(c: Commande): string {
  if (c.rdv) return `${c.rdv.reparation} ${c.rdv.modele}`;
  const l = c.lignes.find((x) => !x.produitId.startsWith("remise-"));
  return l ? l.nom : "Un article";
}

function depuis(iso: string) {
  const min = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const j = Math.round(h / 24);
  return j === 1 ? "hier" : `il y a ${j} jours`;
}

export async function reservationsRecentes(jours = 7, max = 8) {
  const limite = Date.now() - jours * 86_400_000;
  return (await getCommandes())
    .filter((c) => Date.parse(c.creeLe) >= limite && valide(c) && !estEssai(c))
    .slice(0, max)
    .map((c) => ({ id: c.id.slice(-4), quoi: libelle(c), rdv: Boolean(c.rdv), depuis: depuis(c.creeLe) }));
}
