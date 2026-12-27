import Link from "next/link";
import { notFound } from "next/navigation";
import { exigerAdmin } from "@/lib/admin-auth";
import { getCommande, LIBELLES_STATUT } from "@/lib/commandes";
import { dateFr, prix } from "@/lib/format";
import { boutique } from "@/config/entreprise";
import { Coque } from "../../Coque";
import { BadgeStatut } from "../../BadgeStatut";
import { majStatutCommande, pieceCommandee } from "../../actions";
import { arriveePrevue } from "@/lib/rdv";
import { PanneauReservation } from "./PanneauReservation";

export const dynamic = "force-dynamic";

export default async function DetailCommande({ params }: { params: Promise<{ id: string }> }) {
  await exigerAdmin();
  const { id } = await params;
  const c = await getCommande(decodeURIComponent(id));
  if (!c) notFound();
  const arrivee = c.rdv?.pieceCommandeeLe ? await arriveePrevue(c.rdv.pieceCommandeeLe) : undefined;
  const dateRdvJour = c.rdv?.debut.slice(0, 10);
  return (
    <Coque titre={`Commande ${c.id}`} actif="/admin/commandes" actions={<Link href="/admin/commandes" className="btn-ghost btn-sm">← Toutes les commandes</Link>}>
      {c.paiement.fournisseur === "demo" && (
        <p className="mb-4 rounded-2xl bg-yellow-100 p-4 text-sm font-medium text-yellow-900">Commande passée en MODE DÉMO : aucun paiement réel n&apos;a été encaissé.</p>
      )}
      {c.historique.some((h) => h.note?.includes("Stock insuffisant")) && (
        <p className="mb-4 rounded-2xl bg-danger-soft p-4 text-sm font-medium text-danger">⚠️ Stock insuffisant au moment du paiement : vérifiez la disponibilité ou remboursez le client depuis Stripe.</p>
      )}
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <section className="rounded-2xl bg-white p-5 ring-1 ring-line">
            <div className="flex flex-wrap items-center gap-3"><BadgeStatut statut={c.statut} /><span className="text-sm text-muted">Créée le {dateFr(c.creeLe, true)}</span></div>
            <table className="mt-4 w-full text-sm">
              <tbody className="divide-y divide-line">
                {c.lignes.map((l) => (
                  <tr key={`${l.produitId}-${l.varianteId ?? ""}`}>
                    <td className="py-3">{l.nom}{l.variante && <span className="block text-muted">{l.variante}</span>}</td>
                    <td className="py-3 text-center">× {l.quantite}</td>
                    <td className="py-3 text-right">{prix(l.total)}</td>
                  </tr>
                ))}
                <tr><td colSpan={2} className="py-2 text-muted">Sous-total</td><td className="py-2 text-right">{prix(c.sousTotal)}</td></tr>
                <tr><td colSpan={2} className="py-2 text-muted">{c.livraison.mode === "retrait" ? "Retrait" : "Livraison"}</td><td className="py-2 text-right">{prix(c.fraisLivraison)}</td></tr>
                <tr><td colSpan={2} className="py-2 font-semibold">Total TTC</td><td className="py-2 text-right text-lg font-bold">{prix(c.total)}</td></tr>
                {c.aPayerEnLigne != null && (
                  <>
                    <tr><td colSpan={2} className="py-2 text-muted">{c.aPayerEnLigne === 0 ? "Rien payé en ligne" : "Acompte payé en ligne"}</td><td className="py-2 text-right">{prix(c.aPayerEnLigne)}</td></tr>
                    <tr><td colSpan={2} className="py-2 font-semibold text-accent-strong">Reste à encaisser en boutique</td><td className="py-2 text-right text-lg font-bold text-accent-strong">{prix(Math.round((c.total - c.aPayerEnLigne) * 100) / 100)}</td></tr>
                  </>
                )}
              </tbody>
            </table>
          </section>
          <section className="rounded-2xl bg-white p-5 ring-1 ring-line">
            <h2 className="font-semibold">Historique</h2>
            <ol className="mt-3 space-y-2 text-sm">
              {c.historique.map((h, i) => (
                <li key={i} className="flex flex-wrap gap-2"><span className="text-muted">{dateFr(h.date, true)}</span> <strong>{LIBELLES_STATUT[h.statut]}</strong> {h.note && <span>– {h.note}</span>}</li>
              ))}
            </ol>
          </section>
        </div>
        <div className="space-y-6">
          <PanneauReservation c={c} />
          {c.rdv?.pieceEnStock === false && c.statut !== "annulee" && (
            <section className={`rounded-2xl p-5 ring-2 ${arrivee && dateRdvJour && arrivee > dateRdvJour ? "bg-danger-soft ring-danger" : arrivee ? "bg-white ring-line" : "bg-accent-soft ring-accent-strong"}`}>
              <h2 className="font-semibold">{arrivee ? "Pièce commandée" : "⚠️ Pièce à commander"}</h2>
              {arrivee ? (
                <p className="mt-1 text-sm">Arrivée prévue le {dateFr(`${arrivee}T12:00:00Z`)}.{dateRdvJour && arrivee > dateRdvJour && <strong className="text-danger"> C&apos;est après le rendez-vous : appelle le client pour déplacer le créneau.</strong>}</p>
              ) : (
                <form action={pieceCommandee} className="mt-3">
                  <input type="hidden" name="id" value={c.id} />
                  <p className="mb-3 text-sm">{c.rdv.reparation} · {c.rdv.modele}{c.rdv.qualite ? ` · ${c.rdv.qualite}` : ""}. Clique quand tu as passé la commande.</p>
                  <button className="btn-dark w-full">Commande passée</button>
                </form>
              )}
            </section>
          )}
          <section className="rounded-2xl bg-white p-5 ring-1 ring-line">
            <h2 className="font-semibold">Changer le statut</h2>
            <form key={c.majLe} action={majStatutCommande} className="mt-3 space-y-3">
              <input type="hidden" name="id" value={c.id} />
              <label htmlFor="statut" className="sr-only">Statut</label>
              <select id="statut" name="statut" defaultValue={c.statut} className="field">
                {Object.entries(LIBELLES_STATUT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              {c.livraison.mode === "livraison" && (
                <>
                  <label htmlFor="suivi" className="block text-sm font-medium">N° de suivi {boutique.livraison.transporteur} <span className="font-normal text-muted">(si « Expédiée »)</span></label>
                  <input id="suivi" name="suivi" defaultValue={c.suivi?.numero} placeholder="Numéro de l'étiquette" className="field" autoComplete="off" />
                </>
              )}
              <label htmlFor="note" className="sr-only">Note interne</label>
              <input id="note" name="note" placeholder="Note interne (facultatif)" className="field" />
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="prevenir" value="1" defaultChecked className="mt-1" />
                <span>Prévenir le client par e-mail (si « Expédiée » ou « Prête à retirer »)</span>
              </label>
              <button className="btn-dark w-full">Enregistrer</button>
            </form>
            {c.suivi && <p className="mt-3 text-sm">Suivi {c.suivi.transporteur} : <strong>{c.suivi.numero}</strong> <span className="text-muted">({dateFr(c.suivi.expedieLe, true)})</span></p>}
          </section>
          <section className="rounded-2xl bg-white p-5 text-sm ring-1 ring-line">
            <h2 className="font-semibold">Client</h2>
            <p className="mt-2">{c.client.prenom} {c.client.nom}<br /><a className="text-brand" href={`mailto:${c.client.email}`}>{c.client.email}</a><br /><a className="text-brand" href={`tel:${c.client.telephone}`}>{c.client.telephone}</a></p>
            <h2 className="mt-4 font-semibold">{c.livraison.mode === "retrait" ? "Retrait en boutique" : "Adresse de livraison"}</h2>
            {c.livraison.mode === "livraison" && <Link href={`/admin/commandes/${encodeURIComponent(c.id)}/etiquette`} className="btn-ghost btn-sm mt-2" target="_blank">🏷️ Étiquette d&apos;adresse</Link>}
            {c.livraison.mode === "livraison" && <p className="mt-2">{c.livraison.adresse}{c.livraison.complement && <><br />{c.livraison.complement}</>}<br />{c.livraison.codePostal} {c.livraison.ville}</p>}
            {c.note && <><h2 className="mt-4 font-semibold">Remarque du client</h2><p className="mt-2 whitespace-pre-wrap">{c.note}</p></>}
            <h2 className="mt-4 font-semibold">Paiement</h2>
            <p className="mt-2">{c.paiement.fournisseur === "stripe" ? "Stripe" : c.paiement.fournisseur === "boutique" ? (c.rdv ? "À payer en boutique" : c.paiement.payeLe ? "Lien de paiement / boutique" : "Réservation, pas encore payée") : "Démo"}{c.paiement.reference && <><br /><code className="text-xs">{c.paiement.reference}</code></>}{c.paiement.payeLe && <><br />Payé le {dateFr(c.paiement.payeLe, true)}</>}</p>
            <p className="mt-1 text-xs text-muted">E-mail de confirmation : {c.emailEnvoye ? "envoyé" : "non envoyé"}</p>
          </section>
        </div>
      </div>
    </Coque>
  );
}
