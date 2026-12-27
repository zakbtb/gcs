import { notFound } from "next/navigation";
import { exigerAdmin } from "@/lib/admin-auth";
import { getCommande } from "@/lib/commandes";
import { entreprise } from "@/config/entreprise";
import { BoutonImprimer } from "./BoutonImprimer";

export const dynamic = "force-dynamic";

/** Étiquette d'adresse à imprimer (à découper) pour un envoi. */
export default async function Etiquette({ params }: { params: Promise<{ id: string }> }) {
  await exigerAdmin();
  const { id } = await params;
  const c = await getCommande(decodeURIComponent(id));
  if (!c || c.livraison.mode !== "livraison") notFound();
  return (
    <main className="mx-auto max-w-2xl bg-white p-8 text-ink">
      <div className="mb-6 flex items-center justify-between gap-4 print:hidden">
        <p className="text-sm text-muted">Étiquette de la commande {c.id}. Imprime puis découpe le cadre.</p>
        <BoutonImprimer />
      </div>
      <div className="rounded-3xl border-2 border-dashed border-ink p-8">
        <p className="text-xs uppercase tracking-wide text-muted">Expéditeur</p>
        <p className="text-sm">{entreprise.nomCommercial} · {entreprise.adresse.rue}, {entreprise.adresse.codePostal} {entreprise.adresse.ville} · {entreprise.telephone}</p>
        <p className="mt-8 text-xs uppercase tracking-wide text-muted">Destinataire</p>
        <p className="mt-1 text-3xl font-bold leading-tight">{c.client.prenom} {c.client.nom}</p>
        <p className="mt-2 text-2xl leading-snug">{c.livraison.adresse}{c.livraison.complement && <><br />{c.livraison.complement}</>}<br />{c.livraison.codePostal} {c.livraison.ville}</p>
        <p className="mt-2 text-lg">Tél. {c.client.telephone}</p>
        <p className="mt-8 text-sm">Commande {c.id} · {c.lignes.reduce((n, l) => n + l.quantite, 0)} article(s)</p>
      </div>
    </main>
  );
}
