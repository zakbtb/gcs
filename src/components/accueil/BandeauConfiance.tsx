import { BadgeEuro, Clock, ShieldCheck, Stethoscope } from "lucide-react";
import { boutique } from "@/config/entreprise";

/** Bandeau de confiance sous le carrousel : les quatre engagements de l'atelier. */
export function BandeauConfiance() {
  const points = [
    { i: Stethoscope, t: "Diagnostic gratuit", d: "Le prix annoncé avant de réparer" },
    { i: Clock, t: "Réparé dès 30 minutes", d: "Écran et batterie iPhone" },
    { i: ShieldCheck, t: `Garantie ${boutique.garantieReparationMois} mois`, d: "Sur toutes nos réparations" },
    { i: BadgeEuro, t: "Prix TTC affichés", d: "Pièce et main-d'œuvre incluses" },
  ];
  return (
    <section aria-label="Nos engagements" className="border-b border-line bg-white">
      <ul className="container-x grid grid-cols-2 gap-x-4 gap-y-5 py-6 lg:grid-cols-4">
        {points.map(({ i: I, t, d }) => (
          <li key={t} className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><I className="size-5" aria-hidden /></span>
            <span>
              <span className="block text-sm font-semibold sm:text-base">{t}</span>
              <span className="hidden text-sm text-muted sm:block">{d}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
