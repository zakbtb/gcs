import Link from "next/link";
import { CalendarCheck, ShoppingBag } from "lucide-react";
import { reservationsRecentes } from "@/lib/reservations-recentes";

/** Bandeau des dernières réservations faites sur le site (vraies, sans nom). Rien ne s'affiche s'il n'y en a pas. */
export async function DernieresReservations({ sombre = false }: { sombre?: boolean }) {
  const liste = await reservationsRecentes();
  if (liste.length === 0) return null;
  return (
    <section aria-label="Dernières réservations" className={sombre ? "bg-ink text-white" : "border-y border-line bg-white"}>
      <div className="container-x flex items-center gap-4 overflow-hidden py-3 text-sm">
        <span className="flex shrink-0 items-center gap-2 font-semibold">
          <span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:hidden" /><span className="relative inline-flex size-2.5 rounded-full bg-success" /></span>
          Réservé récemment
        </span>
        <ul className="flex min-w-0 gap-6 overflow-x-auto [scrollbar-width:none]">
          {liste.map((r) => (
            <li key={r.id} className="flex shrink-0 items-center gap-1.5">
              {r.rdv ? <CalendarCheck className="size-4 text-brand" aria-hidden /> : <ShoppingBag className="size-4 text-brand" aria-hidden />}
              <span className="font-medium">{r.quoi}</span>
              <span className={sombre ? "text-white/60" : "text-muted"}>· {r.depuis}</span>
            </li>
          ))}
        </ul>
        <Link href="/rendez-vous" className="ml-auto hidden shrink-0 font-semibold text-brand underline-offset-2 hover:underline md:inline">Réserver à mon tour</Link>
      </div>
    </section>
  );
}
