import Link from "next/link";
import { ShieldCheck, Store, CalendarCheck } from "lucide-react";
import { boutique, entreprise } from "@/config/entreprise";
import { getTarifs } from "@/lib/tarifs";
import { getPiecesEnStock } from "@/lib/stock-magasin";
import { dureeRdv, getPlanning, montantAcompte } from "@/lib/rdv";
import { demoAutorise, paiementSuspendu, stripeActif } from "@/lib/stripe";
import { meta } from "@/lib/seo";
import { reservationsRecentes } from "@/lib/reservations-recentes";
import { Reservation, type ChoixReparation } from "./Reservation";

export const dynamic = "force-dynamic";
export const metadata = meta({
  titre: "Prendre rendez-vous pour une réparation",
  description: paiementSuspendu()
    ? "Choisissez votre réparation, le jour et l'heure, et réservez votre créneau sans payer : vous réglez à la boutique. GCS à Montpellier."
    : "Choisissez votre réparation, le jour et l'heure, et payez en ligne ou un acompte. Boutique GCS à Montpellier.",
  chemin: "/rendez-vous",
});

export default async function RendezVous({ searchParams }: { searchParams: Promise<{ modele?: string; reparation?: string; qualite?: string }> }) {
  const sp = await searchParams;
  const [tarifs, planning] = await Promise.all([getTarifs(), getPlanning()]);
  const pieces = await getPiecesEnStock(tarifs);
  const recentes = (await reservationsRecentes(7, 20)).filter((r) => r.rdv).slice(0, 3);
  const sansPaiement = paiementSuspendu();
  const paiement = sansPaiement || stripeActif() || demoAutorise();

  // Toutes les réparations à prix fixe, avec leur prix, l'acompte et la disponibilité de la pièce (calculés ici, côté serveur)
  const choix: ChoixReparation[] = [];
  for (const marque of tarifs.marques) {
    for (const m of marque.modeles) {
      for (const [repId, p] of Object.entries(m.prix)) {
        const rep = tarifs.reparations[repId];
        if (!rep || p == null) continue;
        const qualites: [string, number][] = typeof p === "number" ? [["", p]] : Object.entries(p);
        for (const [q, prix] of qualites) {
          choix.push({
            marque: marque.nom, modeleId: m.id, modele: m.nom, reparationId: repId, reparation: rep.nom, duree: dureeRdv(marque.id, repId, rep.duree), qualite: q, prix,
            acompte: montantAcompte(prix, repId, m.nom),
            ...(pieces ? { enStock: (pieces[`${m.id}|${repId}`] ?? []).includes(q) } : {}),
          });
        }
      }
    }
  }

  return (
    <section className="container-x py-10 sm:py-14">
      <p className="text-sm font-semibold uppercase tracking-wider text-brand">Réparation · Montpellier</p>
      <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Prendre rendez-vous</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">Choisissez votre réparation, le jour et l&apos;heure. {sansPaiement ? "Vous réglez à la boutique, le jour du rendez-vous." : "Payez tout en ligne, ou seulement un acompte et le reste à la boutique."}</p>
      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
        <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-brand" aria-hidden /> Garantie {boutique.garantieReparationMois} mois pièces et main-d&apos;œuvre</li>
        <li className="flex items-center gap-2"><Store className="size-4 text-brand" aria-hidden /> {entreprise.adresse.rue}, {entreprise.adresse.codePostal} {entreprise.adresse.ville}</li>
        <li className="flex items-center gap-2"><CalendarCheck className="size-4 text-brand" aria-hidden /> Sans rendez-vous aussi, aux horaires d&apos;ouverture</li>
      </ul>
      {recentes.length > 0 && (
        <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="font-semibold text-success">● Réservé récemment :</span>
          {recentes.map((r) => <span key={r.id}>{r.quoi} <span className="text-muted">({r.depuis})</span></span>)}
        </p>
      )}
      <div className="mt-10">
        {paiement ? (
          <Reservation choix={choix} planning={planning} pas={boutique.rendezVous.pasMinutes} capacite={boutique.rendezVous.parCreneau} sansPaiement={sansPaiement} initial={{ modeleId: sp.modele, reparationId: sp.reparation, qualite: sp.qualite }} />
        ) : (
          <p className="rounded-2xl bg-white p-6 ring-1 ring-line">La réservation en ligne arrive bientôt. En attendant, <Link href="/reparation-telephone-montpellier#rendez-vous" className="font-semibold text-brand underline">demandez un rendez-vous</Link> ou appelez-nous au {entreprise.telephone}.</p>
        )}
      </div>
    </section>
  );
}
