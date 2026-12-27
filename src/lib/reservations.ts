import "server-only";
import { boutique, entreprise } from "@/config/entreprise";
import { getCommande, getCommandes, majCommande } from "./commandes";
import { envoyerDesole, envoyerLienPaiement, envoyerReservationAcceptee } from "./emails";
import { decrementerStocks, desactiverProduit, getCatalogue, stockDisponible } from "./produits";
import type { Commande } from "./types";

/** Réservation d'article encore ouverte (ni payée, ni annulée). Les RDV de réparation n'en font pas partie. */
export const reservationOuverte = (c: Commande) => !c.rdv && (c.statut === "reservee" || c.statut === "lien_envoye");

export const delaiPaiementHeures = () => boutique.delaiPaiementReservationHeures ?? 24;

const articles = (c: Commande) => c.lignes.filter((l) => !l.produitId.startsWith("remise-"));

/** Les réservations ouvertes sur au moins un même article, dans l'ordre d'arrivée (la commande elle-même comprise). */
export async function fileAttente(c: Commande): Promise<Commande[]> {
  const ids = new Set(articles(c).map((l) => l.produitId));
  return (await getCommandes())
    .filter((x) => (x.id === c.id || reservationOuverte(x)) && !x.rdv && articles(x).some((l) => ids.has(l.produitId)))
    .sort((a, b) => a.creeLe.localeCompare(b.creeLe));
}

/** Jusqu'à 3 articles proches, en stock, d'une même catégorie que la réservation (vente rebond). */
export async function suggestions(c: Commande, n = 3) {
  const ids = new Set(c.lignes.map((l) => l.produitId));
  const tous = (await getCatalogue()).produits; // l'article réservé peut déjà être retiré du site (téléphone vendu)
  const actifs = tous.filter((p) => p.actif);
  const cats = new Set(tous.filter((p) => ids.has(p.id)).map((p) => p.categorie));
  const dispo = actifs.filter((p) => !ids.has(p.id) && (p.surCommande || p.variantes.length > 0 ? true : (p.stock ?? 0) > 0));
  const proches = dispo.filter((p) => cats.has(p.categorie));
  const autres = dispo.filter((p) => !cats.has(p.categorie) && p.misEnAvant);
  return [...proches, ...autres].slice(0, n).map((p) => ({ nom: p.nom, prix: p.prix, url: `${entreprise.siteUrl}/boutique/${p.slug}` }));
}

function note(c: Commande, texte: string, statut = c.statut) {
  c.historique.push({ date: new Date().toISOString(), statut, note: texte });
}

/** La direction colle un lien de paiement (SumUp ou autre) : envoyé au client par e-mail. */
export async function envoyerLien(id: string, lien: string) {
  const c = await majCommande(id, (c) => {
    if (!reservationOuverte(c)) return;
    c.statut = "lien_envoye";
    c.paiement.lien = lien;
    c.paiement.lienEnvoyeLe = new Date().toISOString();
    note(c, "Lien de paiement envoyé");
  });
  if (c?.statut === "lien_envoye") await envoyerLienPaiement(c, delaiPaiementHeures());
  return c;
}

/** Retrait en boutique : la direction accepte, le client paie sur place. */
export async function accepterRetrait(id: string) {
  const c = await majCommande(id, (c) => {
    if (!reservationOuverte(c) || c.livraison.mode !== "retrait") return;
    c.statut = "prete_retrait";
    note(c, "Réservation acceptée : paiement sur place au retrait", "prete_retrait");
  });
  if (c?.statut === "prete_retrait") await envoyerReservationAcceptee(c);
  return c;
}

/** Réservation refusée (client qui ne paie pas, article indisponible…) : mail poli + articles proches. */
export async function refuserReservation(id: string, motif?: string) {
  const c = await majCommande(id, (c) => {
    if (!reservationOuverte(c)) return;
    c.statut = "annulee";
    note(c, `Réservation refusée${motif ? ` : ${motif}` : ""}`, "annulee");
  });
  if (c?.statut === "annulee") await envoyerDesole(c, "refus", await suggestions(c));
  return c;
}

/**
 * Paiement reçu (lien ou sur place) : la commande passe « payée », le stock est décompté,
 * et les autres clients en attente sur un article qui n'est plus disponible reçoivent le mail « désolé » avec des articles proches.
 * Un téléphone (fiche appareil) est une pièce unique : sa fiche est retirée du site.
 */
export async function paiementRecu(id: string, reference?: string) {
  let aTraiter = false;
  const c = await majCommande(id, (c) => {
    if (!reservationOuverte(c) && c.statut !== "prete_retrait") return;
    if (c.stockDecremente) return;
    c.statut = "payee";
    c.paiement.reference = reference || c.paiement.lien || "paiement reçu par la boutique";
    c.paiement.payeLe = new Date().toISOString();
    c.aPayerEnLigne = undefined;
    c.stockDecremente = true;
    note(c, "Paiement reçu", "payee");
    aTraiter = true;
  });
  if (!c || !aTraiter) return { commande: c, prevenus: [] as string[] };

  const ok = await decrementerStocks(c.lignes);
  if (!ok) await majCommande(id, (x) => note(x, "⚠️ Stock insuffisant d'après le site : vérifier l'article."));

  const { produits } = await getCatalogue();
  const vendus = new Set<string>();
  for (const l of articles(c)) {
    const p = produits.find((x) => x.id === l.produitId);
    if (p?.appareil) {
      vendus.add(p.id);
      if (p.actif) await desactiverProduit(p.id); // pièce unique vendue
    }
  }
  const apres = (await getCatalogue()).produits;
  const prevenus: string[] = [];
  for (const autre of (await getCommandes()).filter((x) => x.id !== c.id && reservationOuverte(x))) {
    const bloque = articles(autre).some((l) => {
      if (!c.lignes.some((m) => m.produitId === l.produitId)) return false;
      if (vendus.has(l.produitId)) return true;
      const p = apres.find((x) => x.id === l.produitId);
      return !p || (!p.surCommande && stockDisponible(p, l.varianteId) < l.quantite);
    });
    if (!bloque) continue;
    const annulee = await majCommande(autre.id, (x) => {
      if (!reservationOuverte(x)) return;
      x.statut = "annulee";
      note(x, `Article payé par un autre client (${c.id}) : client prévenu`, "annulee");
    });
    if (annulee?.statut === "annulee") {
      await envoyerDesole(annulee, "vendu", await suggestions(annulee));
      prevenus.push(annulee.id);
    }
  }
  if (prevenus.length) await majCommande(id, (x) => note(x, `Clients prévenus que l'article est parti : ${prevenus.join(", ")}`));
  return { commande: await getCommande(id), prevenus };
}
