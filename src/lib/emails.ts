import "server-only";
import { dateRdv, montantsRdv } from "./rdv-format";
import { boutique, entreprise } from "@/config/entreprise";
import { prix } from "./format";
import { adresseAdmin, envoyerMail } from "./mail";
import type { Commande, Message } from "./types";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function gabarit(titre: string, contenu: string) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(titre)}</title></head>
<body style="margin:0;background:#f7f5ff;font-family:Arial,Helvetica,sans-serif;color:#160c33">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f5ff;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:#160c33;padding:24px 28px;color:#ffffff;font-size:20px;font-weight:bold">GCS <span style="color:#d8ff3e;font-weight:normal;font-size:14px">Global Connect Services · Montpellier</span></td></tr>
<tr><td style="padding:28px">${contenu}</td></tr>
<tr><td style="padding:20px 28px;background:#f7f5ff;font-size:12px;color:#4b5568;line-height:1.6">
${esc(entreprise.raisonSociale)} (${esc(entreprise.nomCommercial)} – ${esc(entreprise.nomComplet)})<br>
${esc(entreprise.adresse.rue)}, ${esc(entreprise.adresse.codePostal)} ${esc(entreprise.adresse.ville)}<br>
${esc(entreprise.telephone)} · ${esc(entreprise.email)} · Snapchat : ${esc(entreprise.snapchat)}<br>
<a href="${entreprise.siteUrl}/cgv" style="color:#5b2ee6">Conditions générales de vente</a> · <a href="${entreprise.siteUrl}/confidentialite" style="color:#5b2ee6">Confidentialité</a>
</td></tr></table></td></tr></table></body></html>`;
}

function tableauLignes(c: Commande) {
  const lignes = c.lignes
    .map(
      (l) => `<tr>
<td style="padding:10px 0;border-bottom:1px solid #e6e1f5">${esc(l.nom)}${l.variante ? `<br><span style="color:#4b5568;font-size:13px">${esc(l.variante)}</span>` : ""}</td>
<td style="padding:10px 0;border-bottom:1px solid #e6e1f5;text-align:center">×${l.quantite}</td>
<td style="padding:10px 0;border-bottom:1px solid #e6e1f5;text-align:right">${prix(l.total)}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;margin:16px 0">${lignes}
<tr><td colspan="2" style="padding:8px 0;color:#4b5568">Sous-total</td><td style="text-align:right">${prix(c.sousTotal)}</td></tr>
<tr><td colspan="2" style="padding:8px 0;color:#4b5568">${c.livraison.mode === "retrait" ? "Retrait en boutique" : "Livraison"}</td><td style="text-align:right">${c.fraisLivraison === 0 ? "Gratuit" : prix(c.fraisLivraison)}</td></tr>
<tr><td colspan="2" style="padding:8px 0;font-weight:bold;font-size:16px">Total TTC</td><td style="text-align:right;font-weight:bold;font-size:16px">${prix(c.total)}</td></tr></table>`;
}

export async function envoyerConfirmationCommande(c: Commande) {
  const lien = `${entreprise.siteUrl}/commande/confirmation?commande=${encodeURIComponent(c.id)}&t=${encodeURIComponent(c.token)}`;
  const livraison =
    c.livraison.mode === "retrait"
      ? `<p><strong>Retrait en boutique</strong> : ${esc(boutique.retrait.delai)}. Adresse : ${esc(entreprise.adresse.rue)}, ${esc(entreprise.adresse.codePostal)} ${esc(entreprise.adresse.ville)}. Munissez-vous de votre numéro de commande.</p>`
      : `<p><strong>Livraison</strong> à : ${esc(c.client.prenom)} ${esc(c.client.nom)}, ${esc(c.livraison.adresse ?? "")} ${esc(c.livraison.complement ?? "")}, ${esc(c.livraison.codePostal ?? "")} ${esc(c.livraison.ville ?? "")}.<br>${esc(boutique.livraison.delai)}.</p>`;

  const html = gabarit(
    `Commande ${c.id} confirmée`,
    `<h1 style="font-size:22px;margin:0 0 8px">Merci ${esc(c.client.prenom)}, votre commande est confirmée !</h1>
<p style="color:#4b5568;margin:0 0 16px">Numéro de commande : <strong style="color:#160c33">${esc(c.id)}</strong></p>
${tableauLignes(c)}
${livraison}
<p><a href="${lien}" style="display:inline-block;background:#d8ff3e;color:#160c33;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">Voir ma commande</a></p>
<p style="font-size:13px;color:#4b5568;line-height:1.6"><strong>Droit de rétractation :</strong> vous disposez de 14 jours à compter de la réception pour vous rétracter, sans avoir à vous justifier. Le formulaire type est disponible dans nos <a href="${entreprise.siteUrl}/cgv#retractation" style="color:#5b2ee6">CGV</a>. Vos produits bénéficient de la garantie légale de conformité (2 ans) et de la garantie des vices cachés.</p>`,
  );
  const text = `Merci ${c.client.prenom}, votre commande ${c.id} est confirmée.
${c.lignes.map((l) => `- ${l.nom}${l.variante ? ` (${l.variante})` : ""} x${l.quantite} : ${prix(l.total)}`).join("\n")}
${c.livraison.mode === "retrait" ? "Retrait en boutique" : "Livraison"} : ${c.fraisLivraison === 0 ? "gratuit" : prix(c.fraisLivraison)}
Total TTC : ${prix(c.total)}
Suivi : ${lien}`;

  await envoyerMail({ to: c.client.email, subject: `Confirmation de votre commande ${c.id} – GCS Montpellier`, html, text });

  const admin = adresseAdmin();
  if (admin) {
    await envoyerMail({
      to: admin,
      subject: `🛒 Nouvelle commande ${c.id} – ${prix(c.total)} (${c.livraison.mode === "retrait" ? "retrait" : "livraison"})`,
      html: gabarit(
        "Nouvelle commande",
        `<h1 style="font-size:20px">Nouvelle commande ${esc(c.id)}</h1><p>${esc(c.client.prenom)} ${esc(c.client.nom)} · ${esc(c.client.email)} · ${esc(c.client.telephone)}</p>${tableauLignes(c)}${livraison}<p><a href="${entreprise.siteUrl}/admin/commandes/${encodeURIComponent(c.id)}">Ouvrir dans l'admin</a></p>`,
      ),
      text: `Nouvelle commande ${c.id} - ${prix(c.total)}`,
      replyTo: c.client.email,
    });
  }
}

/** Prévient le client quand sa commande part chez le transporteur ou est prête en boutique. */
export async function envoyerAvisStatut(c: Commande) {
  const lien = `${entreprise.siteUrl}/commande/confirmation?commande=${encodeURIComponent(c.id)}&t=${encodeURIComponent(c.token)}`;
  const adresse = `${entreprise.adresse.rue}, ${entreprise.adresse.codePostal} ${entreprise.adresse.ville}`;
  let sujet: string, titre: string, corps: string, texte: string;
  if (c.statut === "expediee") {
    const s = c.suivi;
    sujet = `Votre commande ${c.id} est expédiée – GCS Montpellier`;
    titre = "Commande expédiée";
    corps = `<h1 style="font-size:22px;margin:0 0 8px">${esc(c.client.prenom)}, votre commande est en route</h1>
<p>Votre commande <strong>${esc(c.id)}</strong> a été remise à ${esc(s?.transporteur ?? boutique.livraison.transporteur)}.</p>
${s ? `<p style="background:#f7f5ff;padding:16px;border-radius:12px">Numéro de suivi : <strong style="font-size:18px">${esc(s.numero)}</strong><br><span style="font-size:13px;color:#4b5568">Saisissez-le sur le site du transporteur pour suivre votre colis.</span></p>
<p><a href="${boutique.livraison.suiviUrl}" style="display:inline-block;background:#d8ff3e;color:#160c33;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">Suivre mon colis</a></p>` : ""}
<p>Livraison à : ${esc([c.livraison.adresse, c.livraison.complement].filter(Boolean).join(" "))}, ${esc(c.livraison.codePostal ?? "")} ${esc(c.livraison.ville ?? "")}.</p>
<p style="font-size:13px;color:#4b5568">Vérifiez l'état du colis à la réception et signalez-nous tout problème. <a href="${lien}" style="color:#5b2ee6">Voir ma commande</a></p>`;
    texte = `Votre commande ${c.id} est expédiée.${s ? `\nNuméro de suivi ${s.transporteur} : ${s.numero}\nSuivi : ${boutique.livraison.suiviUrl}` : ""}\nCommande : ${lien}`;
  } else if (c.statut === "prete_retrait") {
    sujet = `Votre commande ${c.id} vous attend en boutique – GCS Montpellier`;
    titre = "Commande prête";
    corps = `<h1 style="font-size:22px;margin:0 0 8px">${esc(c.client.prenom)}, votre commande est prête</h1>
<p>Vous pouvez venir retirer la commande <strong>${esc(c.id)}</strong> à la boutique : <strong>${esc(adresse)}</strong>, aux horaires d'ouverture.</p>
<p>Présentez votre numéro de commande (et une pièce d'identité si on vous la demande).</p>
<p><a href="${lien}" style="display:inline-block;background:#d8ff3e;color:#160c33;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">Voir ma commande</a></p>`;
    texte = `Votre commande ${c.id} est prête. Retrait : ${adresse}, aux horaires d'ouverture. Commande : ${lien}`;
  } else return false;
  await envoyerMail({ to: c.client.email, subject: sujet, html: gabarit(titre, corps), text: texte });
  return true;
}

/** Rendez-vous de réparation payé (en entier ou acompte) : e-mail au client et alerte à la boutique. */
export async function envoyerConfirmationRdv(c: Commande) {
  if (!c.rdv) return;
  const lien = `${entreprise.siteUrl}/commande/confirmation?commande=${encodeURIComponent(c.id)}&t=${encodeURIComponent(c.token)}`;
  const { enLigne, enBoutique } = montantsRdv(c);
  const quand = dateRdv(c.rdv.debut);
  const detail = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;margin:16px 0">
<tr><td style="padding:6px 0;color:#4b5568">Téléphone</td><td style="text-align:right">${esc(c.rdv.modele)}</td></tr>
<tr><td style="padding:6px 0;color:#4b5568">Réparation</td><td style="text-align:right">${esc(c.rdv.reparation)}${c.rdv.qualite ? ` (${esc(c.rdv.qualite)})` : ""}</td></tr>
<tr><td style="padding:6px 0;color:#4b5568">Rendez-vous</td><td style="text-align:right"><strong>${esc(quand)}</strong></td></tr>
<tr><td style="padding:6px 0;color:#4b5568">Prix TTC</td><td style="text-align:right">${prix(c.total)}</td></tr>
${enLigne > 0 ? `<tr><td style="padding:6px 0;color:#4b5568">${enBoutique > 0 ? "Acompte payé en ligne" : "Payé en ligne"}</td><td style="text-align:right">${prix(enLigne)}</td></tr>` : ""}
${enBoutique > 0 ? `<tr><td style="padding:6px 0;font-weight:bold">${enLigne > 0 ? "Reste à payer" : "À payer"} en boutique</td><td style="text-align:right;font-weight:bold">${prix(enBoutique)}</td></tr>` : ""}</table>`;
  const adresse = `${esc(entreprise.adresse.rue)}, ${esc(entreprise.adresse.codePostal)} ${esc(entreprise.adresse.ville)}`;
  await envoyerMail({
    to: c.client.email,
    subject: `Rendez-vous réparation ${quand} – GCS Montpellier`,
    html: gabarit(
      `Rendez-vous ${c.id}`,
      `<h1 style="font-size:22px;margin:0 0 8px">Merci ${esc(c.client.prenom)}, votre rendez-vous est réservé !</h1>
<p style="color:#4b5568;margin:0 0 16px">Numéro : <strong style="color:#160c33">${esc(c.id)}</strong></p>
${detail}
<p>On vous attend avec votre téléphone à la boutique : ${adresse}. Un empêchement ? Appelez-nous au ${esc(entreprise.telephone)} pour déplacer le rendez-vous.</p>
<p><a href="${lien}" style="display:inline-block;background:#d8ff3e;color:#160c33;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">Voir mon rendez-vous</a></p>
<p style="font-size:13px;color:#4b5568">Garantie ${boutique.garantieReparationMois} mois pièces et main-d'œuvre.</p>`,
    ),
    text: `Merci ${c.client.prenom}, votre rendez-vous ${c.id} est réservé : ${c.rdv.reparation} ${c.rdv.modele}, ${quand}. ${enLigne > 0 ? `Payé en ligne : ${prix(enLigne)}.` : ""}${enBoutique > 0 ? ` Reste en boutique : ${prix(enBoutique)}.` : ""} Adresse : ${entreprise.adresse.rue}, ${entreprise.adresse.codePostal} ${entreprise.adresse.ville}. ${lien}`,
  });
  const admin = adresseAdmin();
  if (admin) {
    await envoyerMail({
      to: admin,
      subject: `📅 RDV ${quand} – ${c.rdv.reparation} ${c.rdv.modele} (${enLigne === 0 ? "à payer en boutique" : enBoutique > 0 ? `acompte ${prix(enLigne)}` : "payé"})`,
      html: gabarit(
        "Nouveau rendez-vous",
        `<h1 style="font-size:20px">Nouveau rendez-vous ${esc(c.id)}</h1><p>${esc(c.client.prenom)} ${esc(c.client.nom)} · ${esc(c.client.telephone)} · ${esc(c.client.email)}</p>${detail}${c.rdv.pieceEnStock === false ? "<p><strong>⚠️ Pièce indiquée sur commande au moment de la réservation : la commander.</strong></p>" : ""}${c.note ? `<p>Note du client : ${esc(c.note)}</p>` : ""}<p><a href="${entreprise.siteUrl}/admin/rendez-vous">Ouvrir le calendrier</a></p>`,
      ),
      text: `Nouveau RDV ${c.id} : ${quand}, ${c.rdv.reparation} ${c.rdv.modele}`,
      replyTo: c.client.email,
    });
  }
}

const TITRES: Record<Message["type"], string> = {
  contact: "Message de contact",
  "devis-web": "Demande de devis site web",
  "rendez-vous": "Demande de rendez-vous réparation",
  rachat: "Demande d'estimation rachat",
};

export async function envoyerNotificationMessage(m: Message) {
  const details = Object.entries(m.details ?? {})
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#4b5568">${esc(k)}</td><td>${esc(v)}</td></tr>`)
    .join("");
  const corps = `<h1 style="font-size:20px">${TITRES[m.type]}</h1>
<p><strong>${esc(m.nom)}</strong><br>${esc(m.email)}${m.telephone ? ` · ${esc(m.telephone)}` : ""}</p>
${details ? `<table style="font-size:14px;margin:12px 0">${details}</table>` : ""}
<p style="white-space:pre-wrap;background:#f7f5ff;padding:16px;border-radius:12px">${esc(m.contenu)}</p>`;

  const admin = adresseAdmin();
  if (admin) {
    await envoyerMail({
      to: admin,
      subject: `${TITRES[m.type]} – ${m.nom}`,
      html: gabarit(TITRES[m.type], corps),
      text: `${TITRES[m.type]}\n${m.nom} <${m.email}> ${m.telephone ?? ""}\n\n${m.contenu}`,
      replyTo: m.email,
    });
  }
  // Accusé de réception au client
  await envoyerMail({
    to: m.email,
    subject: `Nous avons bien reçu votre demande – GCS Montpellier`,
    html: gabarit(
      "Demande reçue",
      `<h1 style="font-size:20px">Merci ${esc(m.nom)} !</h1><p>Nous avons bien reçu votre ${TITRES[m.type].toLowerCase()} et nous vous répondons au plus vite.</p><p>Besoin d'une réponse immédiate ? Appelez-nous au ${esc(entreprise.telephone)} ou écrivez-nous sur Snapchat : <strong>${esc(entreprise.snapchat)}</strong>.</p>`,
    ),
    text: `Merci ${m.nom}, nous avons bien reçu votre demande et vous répondons au plus vite.`,
  });
}

/* ---------- Réservation d'articles (paiement en ligne suspendu) ---------- */
type Suggestion = { nom: string; prix: number; url: string };

function bouton(lien: string, texte: string) {
  return `<p><a href="${lien}" style="display:inline-block;background:#d8ff3e;color:#160c33;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">${esc(texte)}</a></p>`;
}
const lienCommande = (c: Commande) => `${entreprise.siteUrl}/commande/confirmation?commande=${encodeURIComponent(c.id)}&t=${encodeURIComponent(c.token)}`;

/** Réservation reçue : au client (en attente) et à la boutique (à traiter). */
export async function envoyerReservationArticle(c: Commande) {
  const mode = c.livraison.mode === "retrait" ? "Retrait en boutique" : `Envoi à : ${[c.livraison.adresse, c.livraison.complement].filter(Boolean).join(" ")}, ${c.livraison.codePostal ?? ""} ${c.livraison.ville ?? ""}`;
  await envoyerMail({
    to: c.client.email,
    subject: `Réservation ${c.id} reçue – GCS Montpellier`,
    html: gabarit(
      `Réservation ${c.id}`,
      `<h1 style="font-size:22px;margin:0 0 8px">Merci ${esc(c.client.prenom)}, votre réservation est enregistrée</h1>
<p style="color:#4b5568;margin:0 0 16px">Numéro : <strong style="color:#160c33">${esc(c.id)}</strong> · statut : en attente</p>
${tableauLignes(c)}
<p>${esc(mode)}.</p>
<p>Aucun paiement pour l'instant. Nous vérifions l'article et revenons vers vous rapidement${c.livraison.mode === "retrait" ? " : vous pourrez payer sur place au retrait, ou par lien de paiement" : " avec un lien de paiement sécurisé. L'article est envoyé dès réception du paiement"}.</p>
<p style="font-size:13px;color:#4b5568">Les articles sont attribués au premier client qui paie. Si l'article n'est plus disponible, nous vous prévenons par e-mail.</p>
${bouton(lienCommande(c), "Voir ma réservation")}`,
    ),
    text: `Merci ${c.client.prenom}, votre réservation ${c.id} est enregistrée (en attente). Total : ${prix(c.total)}. Nous revenons vers vous avec un lien de paiement. ${lienCommande(c)}`,
  });
  const admin = adresseAdmin();
  if (admin) {
    await envoyerMail({
      to: admin,
      subject: `🔖 Réservation ${c.id} – ${prix(c.total)} (${c.livraison.mode === "retrait" ? "retrait" : "envoi"}) à traiter`,
      html: gabarit(
        "Nouvelle réservation",
        `<h1 style="font-size:20px">Nouvelle réservation ${esc(c.id)}</h1><p>${esc(c.client.prenom)} ${esc(c.client.nom)} · ${esc(c.client.telephone)} · ${esc(c.client.email)}</p>${tableauLignes(c)}<p>${esc(mode)}</p>${c.note ? `<p>Note du client : ${esc(c.note)}</p>` : ""}${bouton(`${entreprise.siteUrl}/admin/commandes/${encodeURIComponent(c.id)}`, "Accepter ou refuser dans l'admin")}`,
      ),
      text: `Nouvelle réservation ${c.id} - ${prix(c.total)} : ${entreprise.siteUrl}/admin/commandes/${c.id}`,
      replyTo: c.client.email,
    });
  }
}

/** Lien de paiement envoyé par la direction. */
export async function envoyerLienPaiement(c: Commande, heures: number) {
  const lien = c.paiement.lien!;
  await envoyerMail({
    to: c.client.email,
    subject: `Votre article est disponible : lien de paiement ${c.id} – GCS Montpellier`,
    html: gabarit(
      "Lien de paiement",
      `<h1 style="font-size:22px;margin:0 0 8px">${esc(c.client.prenom)}, votre article vous attend</h1>
<p>Votre réservation <strong>${esc(c.id)}</strong> est acceptée. Réglez-la avec ce lien de paiement sécurisé :</p>
${tableauLignes(c)}
${bouton(lien, `Payer ${prix(c.total)}`)}
<p style="font-size:13px;color:#4b5568">L'article est gardé pour vous pendant ${heures} h. Passé ce délai, il peut être proposé au client suivant. ${c.livraison.mode === "retrait" ? "Vous pouvez aussi payer sur place au retrait." : "Nous l'envoyons dès réception du paiement."}</p>`,
    ),
    text: `${c.client.prenom}, votre réservation ${c.id} est acceptée. Payez ${prix(c.total)} ici : ${lien} (gardé ${heures} h).`,
  });
}

/** Réservation acceptée en retrait boutique, paiement sur place. */
export async function envoyerReservationAcceptee(c: Commande) {
  await envoyerMail({
    to: c.client.email,
    subject: `Réservation ${c.id} acceptée – GCS Montpellier`,
    html: gabarit(
      "Réservation acceptée",
      `<h1 style="font-size:22px;margin:0 0 8px">${esc(c.client.prenom)}, votre réservation est acceptée</h1>
<p>Votre article vous attend à la boutique : <strong>${esc(entreprise.adresse.rue)}, ${esc(entreprise.adresse.codePostal)} ${esc(entreprise.adresse.ville)}</strong>, aux horaires d'ouverture. Vous payez sur place.</p>
${tableauLignes(c)}
${bouton(lienCommande(c), "Voir ma réservation")}`,
    ),
    text: `${c.client.prenom}, votre réservation ${c.id} est acceptée. Retrait et paiement à la boutique : ${entreprise.adresse.rue}, ${entreprise.adresse.codePostal} ${entreprise.adresse.ville}.`,
  });
}

/** Article vendu à un autre client, ou réservation refusée : excuse + articles proches (vente rebond). */
export async function envoyerDesole(c: Commande, raison: "vendu" | "refus", suggestions: Suggestion[]) {
  const liste = suggestions.length
    ? `<p style="margin:20px 0 8px;font-weight:bold">Ces articles pourraient vous plaire :</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">${suggestions
        .map((s) => `<tr><td style="padding:10px 0;border-bottom:1px solid #e6e1f5"><a href="${s.url}" style="color:#5b2ee6;font-weight:bold;text-decoration:none">${esc(s.nom)}</a></td><td style="padding:10px 0;border-bottom:1px solid #e6e1f5;text-align:right;font-weight:bold">${prix(s.prix)}</td></tr>`)
        .join("")}</table>
${bouton(`${entreprise.siteUrl}/boutique`, "Voir la boutique")}`
    : bouton(`${entreprise.siteUrl}/boutique`, "Voir la boutique");
  const intro = raison === "vendu"
    ? "Un autre client a payé cet article avant vous, il n'est plus disponible. Nous sommes désolés."
    : "Nous n'avons pas pu donner suite à votre réservation, elle est annulée. Aucun paiement n'a été pris.";
  await envoyerMail({
    to: c.client.email,
    subject: raison === "vendu" ? `Désolé, l'article de votre réservation ${c.id} est parti – GCS Montpellier` : `Réservation ${c.id} annulée – GCS Montpellier`,
    html: gabarit(
      "Réservation",
      `<h1 style="font-size:22px;margin:0 0 8px">${esc(c.client.prenom)}, ${raison === "vendu" ? "quelqu'un a été plus rapide" : "votre réservation est annulée"}</h1>
<p>${intro}</p>
<p style="color:#4b5568;font-size:14px">Réservation ${esc(c.id)} : ${c.lignes.map((l) => esc(l.nom)).join(", ")}.</p>
${liste}
<p style="font-size:13px;color:#4b5568">Une question ? Appelez-nous au ${esc(entreprise.telephone)}.</p>`,
    ),
    text: `${c.client.prenom}, ${intro} Réservation ${c.id}. Voir la boutique : ${entreprise.siteUrl}/boutique`,
  });
}
