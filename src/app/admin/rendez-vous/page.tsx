import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { exigerAdmin } from "@/lib/admin-auth";
import { getCommandes, LIBELLES_STATUT } from "@/lib/commandes";
import { prix } from "@/lib/format";
import { montantsRdv } from "@/lib/rdv-format";
import { boutique, entreprise } from "@/config/entreprise";
import { Coque } from "../Coque";
import { creneauxSansRdv, getJoursFermes, getReglagesSansRdv } from "@/lib/rdv";
import { basculerCreneauSansRdv, basculerJourFerme } from "../actions";

export const dynamic = "force-dynamic";

const ajouter = (ymd: string, n: number) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const aujourdhuiParis = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
const lundi = (ymd: string) => ajouter(ymd, -((new Date(`${ymd}T12:00:00Z`).getUTCDay() + 6) % 7));
const libelleJour = (ymd: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${ymd}T12:00:00Z`));
const finRdv = (debut: string, duree = 30) => {
  const [h, m] = debut.split("T")[1].split(":").map(Number);
  const t = h * 60 + m + duree;
  return `${Math.floor(t / 60)}h${String(t % 60).padStart(2, "0")}`;
};

/** Paiement commencé il y a moins de 20 minutes (créneau encore gardé). */
function paiementRecent(iso: string) {
  return Date.now() - Date.parse(iso) < 20 * 60_000;
}

/** Calendrier des rendez-vous de réparation réservés sur le site, semaine par semaine. */
export default async function RendezVous({ searchParams }: { searchParams: Promise<{ semaine?: string }> }) {
  await exigerAdmin();
  const { semaine } = await searchParams;
  const auj = aujourdhuiParis();
  const debut = lundi(/^\d{4}-\d{2}-\d{2}$/.test(semaine ?? "") ? semaine! : auj);
  const jours = Array.from({ length: 7 }, (_, i) => ajouter(debut, i)).filter((d) => {
    const j = new Date(`${d}T12:00:00Z`).getUTCDay();
    return (entreprise.horaires.find((h) => h.jour === j)?.plages.length ?? 0) > 0;
  });
  const rdvs = (await getCommandes())
    .filter((c) => c.rdv && c.statut !== "en_attente_paiement" && c.statut !== "paiement_refuse")
    .sort((a, b) => a.rdv!.debut.localeCompare(b.rdv!.debut));
  const fermes = await getJoursFermes();
  const reglagesSansRdv = await getReglagesSansRdv();
  const dureeSansRdv = boutique.rendezVous.sansRdv.dureeMinutes;
  const enAttente = (await getCommandes()).filter((c) => c.rdv && c.statut === "en_attente_paiement" && paiementRecent(c.creeLe));

  return (
    <Coque
      titre="Rendez-vous"
      actif="/admin/rendez-vous"
      actions={
        <div className="flex items-center gap-2">
          <Link href={`/admin/rendez-vous?semaine=${ajouter(debut, -7)}`} className="btn-ghost btn-sm" aria-label="Semaine précédente"><ChevronLeft className="size-4" aria-hidden /></Link>
          <Link href="/admin/rendez-vous" className="btn-ghost btn-sm">Cette semaine</Link>
          <Link href={`/admin/rendez-vous?semaine=${ajouter(debut, 7)}`} className="btn-ghost btn-sm" aria-label="Semaine suivante"><ChevronRight className="size-4" aria-hidden /></Link>
        </div>
      }
    >
      <p className="mb-4 text-sm text-muted">
        Semaine du {libelleJour(debut).replace(/\.$/, "")}. Les clients réservent et paient sur le site (en entier ou un acompte). Un créneau en cours de paiement est gardé 20 minutes. Les créneaux « sans RDV » ({dureeSansRdv} min) sont gardés pour les clients qui passent : le site les montre simplement indisponibles.
        {enAttente.length > 0 && <> {enAttente.length} paiement{enAttente.length > 1 ? "s" : ""} en cours.</>}
      </p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {jours.map((d) => {
          const duJour = rdvs.filter((c) => c.rdv!.debut.startsWith(d));
          return (
            <section key={d} className={`rounded-2xl bg-white p-4 ring-1 ${d === auj ? "ring-2 ring-brand" : "ring-line"}`}>
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold first-letter:uppercase">{d === auj ? "Aujourd'hui · " : ""}{libelleJour(d)}</h2>
                <form action={basculerJourFerme}>
                  <input type="hidden" name="date" value={d} />
                  <input type="hidden" name="ferme" value={fermes.includes(d) ? "0" : "1"} />
                  <button className={`rounded-full px-2.5 py-1 text-xs font-semibold ${fermes.includes(d) ? "bg-danger-soft text-danger" : "bg-surface text-muted hover:text-ink"}`}>
                    {fermes.includes(d) ? "Fermé : rouvrir" : "Fermer ce jour"}
                  </button>
                </form>
              </div>
              {fermes.includes(d) && <p className="mt-1 text-xs text-danger">Aucune réservation en ligne ce jour-là.</p>}
              {!fermes.includes(d) && (
                <div className="mt-3 rounded-xl bg-surface p-2.5 text-xs">
                  <p className="font-semibold text-muted">Gardés pour les sans RDV</p>
                  <ul className="mt-1.5 flex flex-wrap gap-1.5">
                    {creneauxSansRdv(d, reglagesSansRdv).map((cle) => (
                      <li key={cle}>
                        <form action={basculerCreneauSansRdv}>
                          <input type="hidden" name="date" value={d} />
                          <input type="hidden" name="heure" value={cle.slice(11)} />
                          <input type="hidden" name="garde" value="0" />
                          <button title="Libérer ce créneau" className="rounded-full bg-white px-2 py-0.5 font-semibold ring-1 ring-line hover:ring-danger">{cle.slice(11).replace(":", "h")} ✕</button>
                        </form>
                      </li>
                    ))}
                  </ul>
                  <form action={basculerCreneauSansRdv} className="mt-2 flex gap-1.5">
                    <input type="hidden" name="date" value={d} />
                    <input type="hidden" name="garde" value="1" />
                    <label htmlFor={`h-${d}`} className="sr-only">Heure à garder</label>
                    <input id={`h-${d}`} name="heure" type="time" step={600} required className="min-w-0 flex-1 rounded-lg border border-line bg-white px-2 py-1" />
                    <button className="rounded-lg bg-ink px-2 py-1 font-semibold text-white">Garder</button>
                  </form>
                </div>
              )}
              {duJour.length === 0 ? (
                <p className="mt-3 text-sm text-muted">Aucun rendez-vous.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {duJour.map((c) => {
                    const { enLigne, enBoutique } = montantsRdv(c);
                    const annule = c.statut === "annulee";
                    return (
                      <li key={c.id}>
                        <Link href={`/admin/commandes/${encodeURIComponent(c.id)}`} className={`block rounded-xl border p-3 text-sm hover:border-ink ${annule ? "border-line bg-surface opacity-60" : "border-brand/30 bg-brand-soft"}`}>
                          <p className="font-display text-base font-bold">{c.rdv!.debut.split("T")[1].replace(":", "h")} – {finRdv(c.rdv!.debut, c.rdv!.dureeMinutes)}{annule && " · annulé"}</p>
                          <p className="font-semibold">{c.rdv!.reparation} · {c.rdv!.modele}</p>
                          {c.rdv!.qualite && <p className="text-muted">{c.rdv!.qualite}</p>}
                          <p className="mt-1">{c.client.prenom} {c.client.nom} · {c.client.telephone}</p>
                          <p className="mt-1 text-xs font-semibold">
                            {enLigne === 0 ? <span className="text-accent-strong">À payer en boutique : {prix(enBoutique)}</span> : enBoutique > 0 ? <span className="text-accent-strong">Acompte {prix(enLigne)} payé · reste {prix(enBoutique)}</span> : <span className="text-success">Payé {prix(enLigne)}</span>}
                            {c.rdv!.pieceEnStock === false && <span className={`ml-1 ${c.rdv!.pieceCommandeeLe ? "text-success" : "text-danger"}`}>· {c.rdv!.pieceCommandeeLe ? "pièce commandée" : "pièce à commander"}</span>}
                          </p>
                          {c.statut !== "payee" && !annule && <p className="text-xs text-muted">{LIBELLES_STATUT[c.statut]}</p>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </Coque>
  );
}
