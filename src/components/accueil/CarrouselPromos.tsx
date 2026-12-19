"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Une affiche du carrousel. `barre` = prix réellement pratiqué avant la promo. */
type Promo = {
  id: string;
  surtitre: string;
  titre: string;
  prix: string;
  barre?: string;
  note: string;
  image: string;
  alt: string;
  href: string;
  action: string;
};

/** Promos du moment, reprises des affiches de la boutique. Prix TTC. */
const PROMOS: Promo[] = [
  {
    id: "verre-trempe",
    surtitre: "Protection",
    titre: "Verre trempé",
    prix: "Offert",
    note: "Avec toute réparation.",
    image: "/promos/verre-trempe.jpg",
    alt: "Verre trempé posé au-dessus d'un téléphone",
    href: "/reparation-telephone-montpellier#simulateur",
    action: "Voir le prix de ma réparation",
  },
  {
    id: "batterie",
    surtitre: "Réparation",
    titre: "Batterie toutes marques",
    prix: "35 €",
    note: "Prix TTC, batterie posée. Garantie 6 mois.",
    image: "/promos/batterie.jpg",
    alt: "Téléphone ouvert avec une batterie neuve à côté",
    href: "/reparation-telephone-montpellier#rendez-vous",
    action: "Prendre rendez-vous",
  },
  {
    id: "vitre-arriere",
    surtitre: "Réparation",
    titre: "Vitre arrière iPhone",
    prix: "59 €",
    note: "Prix TTC, vitre sans logo, posée. Garantie 6 mois.",
    image: "/promos/vitre-arriere.jpg",
    alt: "Téléphone vu de dos avec une vitre arrière neuve",
    href: "/reparation-telephone-montpellier#rendez-vous",
    action: "Prendre rendez-vous",
  },
  {
    id: "pack-protection",
    surtitre: "Protection",
    titre: "Pack coque + film hydrogel",
    prix: "20 €",
    barre: "25 €",
    note: "Prix TTC, une coque et un film hydrogel transparent.",
    image: "/promos/pack-protection.jpg",
    alt: "Une coque noire et un téléphone avec son film de protection",
    href: "/boutique",
    action: "Voir la boutique",
  },
  {
    id: "diagnostic",
    surtitre: "Atelier",
    titre: "Diagnostic",
    prix: "Gratuit",
    note: "On vous annonce le prix avant de réparer.",
    image: "/promos/diagnostic.jpg",
    alt: "Téléphone posé sur un socle",
    href: "/reparation-telephone-montpellier#rendez-vous",
    action: "Prendre rendez-vous",
  },
];

const DELAI_MS = 6000;

/** Grandes affiches promo qui défilent en haut de l'accueil. */
export function CarrouselPromos() {
  const piste = useRef<HTMLDivElement>(null);
  const [actif, setActif] = useState(0);
  const [pause, setPause] = useState(false);

  const aller = (i: number) => {
    const el = piste.current;
    if (!el) return;
    const n = (i + PROMOS.length) % PROMOS.length;
    el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" });
  };

  // Suit l'affiche visible quand on fait défiler au doigt.
  useEffect(() => {
    const el = piste.current;
    if (!el) return;
    const maj = () => setActif(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener("scroll", maj, { passive: true });
    return () => el.removeEventListener("scroll", maj);
  }, []);

  // Défilement automatique, coupé si la personne préfère moins d'animations ou interagit.
  useEffect(() => {
    if (pause) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => aller(actif + 1), DELAI_MS);
    return () => window.clearInterval(t);
  }, [actif, pause]);

  return (
    <section
      className="relative bg-brand text-white"
      aria-roledescription="carrousel"
      aria-label="Les promos du moment"
      onMouseEnter={() => setPause(true)}
      onMouseLeave={() => setPause(false)}
      onFocusCapture={() => setPause(true)}
      onTouchStart={() => setPause(true)}
    >
      <div
        ref={piste}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") aller(actif + 1);
          if (e.key === "ArrowLeft") aller(actif - 1);
        }}
      >
        {PROMOS.map((p, i) => (
          <article
            key={p.id}
            className="grid min-w-0 shrink-0 basis-full snap-start grid-rows-[auto_1fr] md:grid-cols-2 md:grid-rows-1"
            aria-roledescription="affiche"
            aria-label={`${i + 1} sur ${PROMOS.length} : ${p.titre}`}
          >
            <img
              src={p.image}
              alt={p.alt}
              width={1024}
              height={688}
              loading={i === 0 ? "eager" : "lazy"}
              className="aspect-[3/2] w-full object-cover md:order-2 md:aspect-auto md:h-full md:min-h-[25rem]"
            />
            <div className="flex flex-col justify-center gap-3 border-t-8 border-accent px-5 pb-14 pt-6 sm:px-10 md:border-l-8 md:border-t-0 md:py-10 lg:px-16">
              <p className="flex items-center gap-3 text-sm font-extrabold uppercase tracking-[0.14em]">
                <span className="-skew-x-6 bg-accent px-3 py-1 text-base tracking-wide text-ink">PROMO</span>
                {p.surtitre}
              </p>
              <h2 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">{p.titre}</h2>
              <p className="flex flex-wrap items-baseline gap-x-4 font-display font-extrabold leading-none">
                <span className="text-6xl uppercase text-accent sm:text-7xl lg:text-8xl">{p.prix}</span>
                {p.barre && <span className="text-3xl line-through decoration-accent decoration-4">{p.barre}</span>}
              </p>
              <p className="text-base font-medium sm:text-lg">{p.note}</p>
              <Link href={p.href} className="btn-accent mt-2 self-start">{p.action}</Link>
            </div>
          </article>
        ))}
      </div>

      <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-3 md:justify-start md:pl-10 lg:pl-16">
        <button type="button" onClick={() => { setPause(true); aller(actif - 1); }} aria-label="Promo précédente" className="grid size-9 place-items-center rounded-full bg-ink text-white hover:bg-ink-3">
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <div className="flex items-center gap-2">
          {PROMOS.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => { setPause(true); aller(i); }}
              aria-label={`Afficher la promo ${i + 1} : ${p.titre}`}
              aria-current={i === actif}
              className={`h-2.5 rounded-full transition-[width,background-color] duration-200 ${i === actif ? "w-7 bg-accent" : "w-2.5 bg-white/50"}`}
            />
          ))}
        </div>
        <button type="button" onClick={() => { setPause(true); aller(actif + 1); }} aria-label="Promo suivante" className="grid size-9 place-items-center rounded-full bg-ink text-white hover:bg-ink-3">
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
    </section>
  );
}
