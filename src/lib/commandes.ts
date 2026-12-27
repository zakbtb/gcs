import "server-only";
import { boutique, offreCoques } from "@/config/entreprise";
import { arrondi } from "./format";
import {
  decrementerStocks,
  getCatalogue,
  getVariante,
  libelleVariante,
  prixVariante,
  stockDisponible,
} from "./produits";
import { idAleatoire, jeton, lireJson, modifierJson } from "./store";
import type { Commande, LigneCommande, LignePanier, ModeLivraison, Produit, StatutCommande } from "./types";
import { envoyerConfirmationCommande, envoyerConfirmationRdv } from "./emails";
import { estLigneOffre, evaluerLigneOffre } from "./offre-telephone";
import { estLigneHydrogel, evaluerLigneHydrogel, STOCK_HYDROGEL } from "./hydrogel-panier";

const FICHIER = "commandes.json";

export const LIBELLES_STATUT: Record<StatutCommande, string> = {
  en_attente_paiement: "En attente de paiement",
  payee: "Payée",
  en_preparation: "En préparation",
  expediee: "Expédiée",
  prete_retrait: "Prête à retirer",
  livree: "Livrée / retirée",
  annulee: "Annulée",
  paiement_refuse: "Paiement refusé",
  reservee: "Réservé, non payé",
  lien_envoye: "Lien de paiement envoyé",
};

export function fraisLivraison(mode: ModeLivraison, sousTotal: number): number {
  if (mode === "retrait") return boutique.retrait.prix;
  const seuil = boutique.livraison.gratuiteDes;
  if (seuil != null && sousTotal >= seuil) return 0;
  return boutique.livraison.prix;
}

export type ProblemeStock = { produitId: string; varianteId?: string; nom: string; disponible: number };

/** Recalcule le panier côté serveur à partir du catalogue (on ne fait jamais confiance aux prix envoyés par le navigateur). */
export async function evaluerPanier(panier: LignePanier[]) {
  const { produits } = await getCatalogue();
  const lignes: LigneCommande[] = [];
  const problemes: ProblemeStock[] = [];

  for (const item of panier) {
    const quantite = Math.max(1, Math.min(99, Math.floor(Number(item.quantite) || 0)));
    // Rendez-vous de réparation : pas un article du panier, prix fixé à la réservation
    if (item.produitId.startsWith("rdv-")) continue;
    // Remise calculée plus bas (offre coques) : jamais reprise du navigateur
    if (item.produitId.startsWith("remise-")) continue;
    // Offre avec un téléphone : prix fixé ici ; sans le téléphone dans le panier, la ligne est ignorée (jamais facturée).
    if (estLigneOffre(item.produitId)) {
      const o = evaluerLigneOffre(item, panier, produits);
      if (!o) continue;
      const q = Math.min(quantite, o.quantiteMax);
      lignes.push({
        produitId: item.produitId,
        varianteId: o.telephone.id,
        nom: o.article.nom,
        variante: `Offre avec votre ${o.telephone.appareil.modele}${o.article.prixNormal ? ` (au lieu de ${o.article.prixNormal.toFixed(2).replace(".", ",")} €)` : ""}`,
        image: o.telephone.images[0],
        prixUnitaire: o.article.prix,
        quantite: q,
        total: arrondi(o.article.prix * q),
      });
      continue;
    }
    // Protection hydrogel sur mesure : prix de la config, posée en boutique
    if (estLigneHydrogel(item.produitId)) {
      const h = evaluerLigneHydrogel(item);
      if (!h) continue;
      const q = Math.min(quantite, STOCK_HYDROGEL);
      lignes.push({
        produitId: item.produitId,
        varianteId: h.modele,
        nom: `Protection d'écran hydrogel ${h.type.nom.toLowerCase()}`,
        variante: `${h.modele} · découpée sur mesure et posée en boutique`,
        prixUnitaire: h.type.prix,
        quantite: q,
        total: arrondi(h.type.prix * q),
      });
      continue;
    }
    const p = produits.find((x) => x.id === item.produitId && x.actif);
    if (!p) {
      problemes.push({ produitId: item.produitId, nom: "Produit indisponible", disponible: 0 });
      continue;
    }
    const v = getVariante(p, item.varianteId);
    if (p.variantes.length > 0 && !v) {
      problemes.push({ produitId: p.id, nom: p.nom, disponible: 0 });
      continue;
    }
    const dispo = stockDisponible(p, v?.id);
    const nom = v ? `${p.nom} (${libelleVariante(v)})` : p.nom;
    if (dispo < quantite) problemes.push({ produitId: p.id, varianteId: v?.id, nom, disponible: dispo });
    const pu = prixVariante(p, v?.id);
    lignes.push({
      produitId: p.id,
      varianteId: v?.id,
      nom: p.nom,
      // Appareils sur commande : la référence sert à GCS pour le commander chez le fournisseur
      variante: p.appareil ? `Réf. ${p.appareil.reference} · commandé sur demande` : libelleVariante(v),
      image: v?.image ?? p.images[0],
      prixUnitaire: pu,
      quantite,
      total: arrondi(pu * quantite),
    });
  }
  const remise = remiseCoques(lignes, produits);
  if (remise) lignes.push(remise);
  const sousTotal = arrondi(lignes.reduce((s, l) => s + l.total, 0));
  return { lignes, problemes, sousTotal };
}

export type DonneesCommande = {
  client: Commande["client"];
  livraison: Commande["livraison"];
  note?: string;
  panier: LignePanier[];
  fournisseur: "stripe" | "demo" | "boutique";
};

export async function creerCommande(d: DonneesCommande) {
  const { lignes, problemes, sousTotal } = await evaluerPanier(d.panier);
  if (lignes.length === 0) return { ok: false as const, erreur: "panier_vide" as const, problemes };
  if (problemes.length > 0) return { ok: false as const, erreur: "rupture" as const, problemes };

  const frais = fraisLivraison(d.livraison.mode, sousTotal);
  const maintenant = new Date();
  const ymd = maintenant.toISOString().slice(2, 10).replace(/-/g, "");
  const statutInitial = d.fournisseur === "boutique" ? ("reservee" as const) : ("en_attente_paiement" as const); // réservation d'articles sans paiement
  const commande: Commande = {
    id: `GCS-${ymd}-${idAleatoire(4)}`,
    token: jeton(),
    creeLe: maintenant.toISOString(),
    majLe: maintenant.toISOString(),
    statut: statutInitial,
    client: d.client,
    livraison: d.livraison,
    note: d.note,
    lignes,
    sousTotal,
    fraisLivraison: frais,
    total: arrondi(sousTotal + frais),
    paiement: { fournisseur: d.fournisseur },
    historique: [{ date: maintenant.toISOString(), statut: statutInitial }],
  };
  await modifierJson<Commande[]>(FICHIER, [], (liste) => {
    liste.push(commande);
  });
  return { ok: true as const, commande };
}

export async function getCommandes(): Promise<Commande[]> {
  const liste = await lireJson<Commande[]>(FICHIER, []);
  return liste.sort((a, b) => b.creeLe.localeCompare(a.creeLe));
}

export async function getCommande(id: string): Promise<Commande | undefined> {
  const liste = await lireJson<Commande[]>(FICHIER, []);
  return liste.find((c) => c.id === id);
}

/** Récupère une commande uniquement si le jeton secret correspond (accès client sans compte). */
export async function getCommandeClient(id: string, token: string): Promise<Commande | undefined> {
  const c = await getCommande(id);
  if (!c || !token || c.token.length !== token.length) return undefined;
  const crypto = await import("node:crypto");
  return crypto.timingSafeEqual(Buffer.from(c.token), Buffer.from(token)) ? c : undefined;
}

export async function majCommande(id: string, modif: (c: Commande) => void) {
  return modifierJson<Commande[], Commande | undefined>(FICHIER, [], (liste) => {
    const c = liste.find((x) => x.id === id);
    if (!c) return undefined;
    modif(c);
    c.majLe = new Date().toISOString();
    return structuredClone(c);
  });
}

export async function changerStatut(id: string, statut: StatutCommande, note?: string, numeroSuivi?: string) {
  return majCommande(id, (c) => {
    const maintenant = new Date().toISOString();
    c.statut = statut;
    if (numeroSuivi) c.suivi = { transporteur: boutique.livraison.transporteur, numero: numeroSuivi, expedieLe: maintenant };
    c.historique.push({ date: maintenant, statut, note: [numeroSuivi && `Suivi ${boutique.livraison.transporteur} : ${numeroSuivi}`, note].filter(Boolean).join(" · ") || undefined });
  });
}

/** Ajoute une précision à la dernière ligne de l'historique. */
export async function noterHistorique(id: string, texte: string) {
  return majCommande(id, (c) => {
    const h = c.historique.at(-1);
    if (h) h.note = h.note ? `${h.note} · ${texte}` : texte;
  });
}

/**
 * Marque une commande comme payée. Idempotent : peut être appelée par le webhook
 * Stripe ET par la page de confirmation sans double décrément de stock ni double e-mail.
 */
export async function confirmerPaiement(id: string, reference: string) {
  let aTraiter = false;
  const c = await majCommande(id, (c) => {
    if (c.statut === "en_attente_paiement" || c.statut === "paiement_refuse") {
      c.statut = "payee";
      c.paiement.reference = reference;
      c.paiement.payeLe = new Date().toISOString();
      c.paiement.erreur = undefined;
      c.historique.push({ date: c.paiement.payeLe, statut: "payee" });
      aTraiter = !c.stockDecremente;
      c.stockDecremente = true; // réservé immédiatement pour éviter un double traitement concurrent
    }
  });
  if (!c || !aTraiter) return c;

  const ok = c.rdv ? true : await decrementerStocks(c.lignes); // rendez-vous : aucun article à décompter
  if (!ok) {
    await majCommande(id, (x) => {
      x.historique.push({
        date: new Date().toISOString(),
        statut: x.statut,
        note: "⚠️ Stock insuffisant au moment du paiement : vérifier la disponibilité ou rembourser le client.",
      });
    });
  }
  try {
    await (c.rdv ? envoyerConfirmationRdv(c) : envoyerConfirmationCommande(c));
    await majCommande(id, (x) => {
      x.emailEnvoye = true;
    });
  } catch (e) {
    console.error("[commande] échec envoi e-mail", e);
  }
  return getCommande(id);
}

export async function signalerPaiementRefuse(id: string, erreur: string) {
  return majCommande(id, (c) => {
    if (c.statut !== "en_attente_paiement") return;
    c.paiement.erreur = erreur;
    c.historique.push({ date: new Date().toISOString(), statut: "en_attente_paiement", note: `Paiement refusé : ${erreur}` });
  });
}

/** Offre « 2 coques pour 14,90 € » : les coques éligibles sont groupées par 2 (les plus chères ensemble, au mieux pour le client). */
export function remiseCoques(lignes: LigneCommande[], produits: Produit[]): LigneCommande | null {
  if (!offreCoques.actif) return null;
  const prixUnites: number[] = [];
  for (const l of lignes) {
    const p = produits.find((x) => x.id === l.produitId);
    if (!p || p.categorie !== "coques" || !p.compatibilite.some((m) => offreCoques.modeles.test(m))) continue;
    for (let i = 0; i < l.quantite; i++) prixUnites.push(l.prixUnitaire);
  }
  prixUnites.sort((a, b) => b - a);
  let remise = 0;
  for (let i = 0; i + offreCoques.taille <= prixUnites.length; i += offreCoques.taille) {
    const lot = prixUnites.slice(i, i + offreCoques.taille).reduce((s, x) => s + x, 0);
    remise += Math.max(0, lot - offreCoques.prixLot);
  }
  remise = arrondi(remise);
  if (remise <= 0) return null;
  return { produitId: "remise-coques", nom: offreCoques.libelle, prixUnitaire: -remise, quantite: 1, total: -remise };
}
