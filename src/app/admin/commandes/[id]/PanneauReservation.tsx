import Link from "next/link";
import { dateFr, prix } from "@/lib/format";
import { delaiPaiementHeures, fileAttente, reservationOuverte } from "@/lib/reservations";
import type { Commande } from "@/lib/types";
import { actionReservation } from "../../actions";

/** Numéro français → format wa.me (33…). */
function whatsapp(tel: string) {
  let n = tel.replace(/[^\d+]/g, "");
  if (n.startsWith("+")) n = n.slice(1);
  else if (n.startsWith("00")) n = n.slice(2);
  else if (n.startsWith("0")) n = `33${n.slice(1)}`;
  return n;
}

const heuresDepuis = (iso?: string) => (iso ? (Date.now() - new Date(iso).getTime()) / 36e5 : 0);

function depuis(iso: string) {
  const h = heuresDepuis(iso);
  return h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${Math.floor(h)} h` : `${Math.floor(h / 24)} j`;
}

/** Réservation d'article (paiement en ligne suspendu) : file d'attente, lien de paiement, accepter ou refuser. */
export async function PanneauReservation({ c }: { c: Commande }) {
  const ouverte = reservationOuverte(c);
  if (c.rdv || (!ouverte && c.statut !== "prete_retrait") || c.paiement.fournisseur !== "boutique") return null;
  const file = await fileAttente(c);
  const rang = file.findIndex((x) => x.id === c.id) + 1;
  const delai = delaiPaiementHeures();
  const heuresLien = heuresDepuis(c.paiement.lienEnvoyeLe);
  const message = `Bonjour ${c.client.prenom}, c'est GCS. Votre réservation ${c.id} (${prix(c.total)}) est acceptée. Lien de paiement sécurisé : ${c.paiement.lien ?? ""}`;
  return (
    <section className="rounded-2xl bg-white p-5 ring-2 ring-brand">
      <h2 className="font-semibold">Réservation à traiter</h2>
      <p className="mt-1 text-sm text-muted">Le client n&apos;a rien payé. Envoie un lien de paiement, chacun son tour : le premier qui paie a l&apos;article, les autres sont prévenus automatiquement.</p>

      {file.length > 1 && (
        <div className="mt-4 rounded-xl bg-surface p-3 text-sm">
          <p className="font-medium">File d&apos;attente sur cet article : {rang === 1 ? "1er" : `${rang}e`} sur {file.length}</p>
          <ol className="mt-2 space-y-1">
            {file.map((x, i) => (
              <li key={x.id} className={x.id === c.id ? "font-semibold" : ""}>
                {i + 1}. <Link className="text-brand" href={`/admin/commandes/${encodeURIComponent(x.id)}`}>{x.id}</Link> · {x.client.prenom} {x.client.nom.slice(0, 1)}. · {dateFr(x.creeLe, true)}{x.statut === "lien_envoye" && " · lien envoyé"}
              </li>
            ))}
          </ol>
        </div>
      )}

      {c.statut === "lien_envoye" && c.paiement.lienEnvoyeLe && (
        <p className={`mt-4 rounded-xl p-3 text-sm font-medium ${heuresLien > delai ? "bg-danger-soft text-danger" : "bg-accent-soft text-accent-strong"}`}>
          Lien envoyé il y a {depuis(c.paiement.lienEnvoyeLe)} (délai : {delai} h).{heuresLien > delai && " Délai dépassé : tu peux refuser et passer au client suivant."}
          <br /><a className="break-all underline" href={c.paiement.lien} target="_blank" rel="noreferrer">{c.paiement.lien}</a>
        </p>
      )}

      {ouverte && (
        <form action={actionReservation} className="mt-4 space-y-2">
          <input type="hidden" name="id" value={c.id} />
          <input type="hidden" name="action" value="lien" />
          <label htmlFor="lien" className="block text-sm font-medium">Lien de paiement (SumUp ou autre) pour {prix(c.total)}</label>
          <input id="lien" name="lien" type="url" required placeholder="https://…" className="field" autoComplete="off" />
          <button className="btn-accent w-full">{c.statut === "lien_envoye" ? "Renvoyer un lien par e-mail" : "Envoyer le lien par e-mail"}</button>
        </form>
      )}
      {c.paiement.lien && (
        <a className="btn-ghost btn-sm mt-2 w-full" href={`https://wa.me/${whatsapp(c.client.telephone)}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">Envoyer aussi le lien sur WhatsApp</a>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <form action={actionReservation} className="min-w-40 flex-1">
          <input type="hidden" name="id" value={c.id} />
          <input type="hidden" name="action" value="paye" />
          <button className="btn-dark w-full">✅ Paiement reçu</button>
        </form>
        {ouverte && c.livraison.mode === "retrait" && (
          <form action={actionReservation} className="min-w-40 flex-1">
            <input type="hidden" name="id" value={c.id} />
            <input type="hidden" name="action" value="retrait" />
            <button className="btn-ghost w-full">Accepter : paiement au retrait</button>
          </form>
        )}
      </div>
      {ouverte && (
        <form action={actionReservation} className="mt-2 flex gap-2">
          <input type="hidden" name="id" value={c.id} />
          <input type="hidden" name="action" value="refuser" />
          <label htmlFor="motif" className="sr-only">Motif (interne)</label>
          <input id="motif" name="motif" placeholder="Motif interne (facultatif)" className="field" />
          <button className="btn-ghost shrink-0 text-danger">Refuser</button>
        </form>
      )}
      <p className="mt-3 text-xs text-muted">« Paiement reçu » décompte le stock, retire la fiche d&apos;un téléphone vendu et envoie aux autres clients en attente un e-mail d&apos;excuse avec des articles proches. « Refuser » envoie un e-mail poli avec des articles proches.</p>
    </section>
  );
}
