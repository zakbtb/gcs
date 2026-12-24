"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { PROMOS } from "./promos";

/**
 * Les promos du moment : une bande de cartes qui glisse au doigt (et aux flèches sur ordinateur).
 * Remplace l'ancien carrousel plein écran qui passait avant le message de la boutique.
 */
export function BandePromos() {
  const piste = useRef<HTMLUListElement>(null);
  const defiler = (sens: 1 | -1) => {
    const el = piste.current;
    if (!el) return;
    const carte = el.querySelector<HTMLElement>("li");
    el.scrollBy({ left: sens * ((carte?.offsetWidth ?? 320) + 16), behavior: "smooth" });
  };

  return (
    <section className="bg-surface py-12 sm:py-16" aria-labelledby="titre-promos">
      <div className="container-x flex items-end justify-between gap-6">
        <div>
          <h2 id="titre-promos" className="text-2xl font-extrabold sm:text-3xl">Les promos du moment</h2>
          <p className="mt-1 text-muted">Prix TTC, les mêmes qu&apos;en boutique.</p>
        </div>
        <div className="hidden gap-2 md:flex">
          <button type="button" onClick={() => defiler(-1)} aria-label="Promos précédentes" className="grid size-11 place-items-center rounded-full border border-line bg-white text-ink transition-[background-color,transform] duration-150 hover:bg-brand-soft active:scale-95">
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" onClick={() => defiler(1)} aria-label="Promos suivantes" className="grid size-11 place-items-center rounded-full border border-line bg-white text-ink transition-[background-color,transform] duration-150 hover:bg-brand-soft active:scale-95">
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>
      </div>

      <ul
        ref={piste}
        className="bande mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:px-6 lg:px-[max(2rem,calc((100vw-80rem)/2+2rem))] scroll-px-4 sm:scroll-px-6 lg:scroll-px-[max(2rem,calc((100vw-80rem)/2+2rem))]"
        aria-label="Promos"
      >
        {PROMOS.map((p, i) => (
          <li key={p.id} className="w-[78vw] max-w-[22rem] shrink-0 snap-start sm:w-[20rem]">
            <Link href={p.href} className="group flex h-full flex-col overflow-hidden rounded-3xl bg-ink text-white shadow-card transition-transform duration-200 ease-out hover:-translate-y-1 active:scale-[0.99]">
              <div className="relative aspect-[4/3] overflow-hidden">
                <img
                  src={p.image}
                  alt={p.alt}
                  width={1024}
                  height={768}
                  loading={i < 2 ? "eager" : "lazy"}
                  className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                />
                <span className="absolute left-4 top-4 rounded-full bg-accent px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-ink">{p.surtitre}</span>
              </div>
              <div className="flex flex-1 flex-col gap-1 p-5">
                <h3 className="font-display text-xl font-bold leading-tight">{p.titre}</h3>
                <p className="flex items-baseline gap-2 font-display font-extrabold leading-none">
                  <span className="text-4xl text-accent">{p.prix}</span>
                  {p.barre && <span className="text-lg text-white/60 line-through decoration-accent decoration-2">{p.barre}</span>}
                </p>
                <p className="text-sm text-white/75">{p.note}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-semibold text-accent">
                  {p.action} <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" aria-hidden />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
