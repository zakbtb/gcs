"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, Menu, ShoppingBag, X, Sparkles } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { StatutOuverture } from "@/components/ui/StatutOuverture";
import { usePanier } from "@/components/panier/PanierProvider";
import { entreprise } from "@/config/entreprise";
import { RechercheModele } from "./RechercheModele";

type LienNav = { href: string; nom: string; vedette?: boolean; aussi?: string[]; sous?: { href: string; nom: string }[] };

/** Menu principal : 5 entrées, le reste est rangé dans les sous-menus. */
export const NAVIGATION: LienNav[] = [
  {
    href: "/reparation-telephone-montpellier",
    nom: "Réparation",
    vedette: true,
  },
  {
    href: "/boutique",
    nom: "Boutique",
    aussi: ["/telephones-reconditionnes"],
    sous: [
      { href: "/telephones-reconditionnes", nom: "iPhone reconditionnés" },
      { href: "/boutique/protection-hydrogel", nom: "Protection hydrogel" },
      { href: "/boutique?acc-categorie=batteries-externes#accessoires", nom: "Batteries externes" },
      { href: "/boutique?acc-categorie=chargeurs#accessoires", nom: "Chargeurs" },
      { href: "/boutique?acc-categorie=audio#accessoires", nom: "Écouteurs & audio" },
      { href: "/boutique#accessoires", nom: "Tous les accessoires" },
    ],
  },
  {
    href: "/telephone",
    nom: "Marques",
    sous: [
      { href: "/telephone#apple", nom: "Apple" },
      { href: "/telephone#samsung", nom: "Samsung" },
      { href: "/telephone#xiaomi", nom: "Xiaomi" },
      { href: "/telephone#redmi", nom: "Redmi" },
      { href: "/telephone#google", nom: "Google Pixel" },
      { href: "/telephone#oppo", nom: "Oppo" },
      { href: "/telephone", nom: "Toutes les marques" },
    ],
  },
  {
    href: "/services",
    nom: "Services",
    aussi: ["/creation-site-web-montpellier"],
    sous: [
      { href: "/services#carte-grise", nom: "Carte grise & démarches" },
      { href: "/services#billets-avion", nom: "Voyages & billets" },
      { href: "/services#transfert-argent", nom: "Argent, colis, papiers" },
      { href: "/services#estimation", nom: "Rachat de votre téléphone" },
      { href: "/creation-site-web-montpellier", nom: "Création de sites web" },
    ],
  },
  {
    href: "/contact",
    nom: "Contact",
    aussi: ["/a-propos"],
    sous: [
      { href: "/contact", nom: "Adresse, horaires, message" },
      { href: "/a-propos", nom: "À propos de GCS" },
    ],
  },
];

export function Header() {
  const pathname = usePathname();
  // Le menu est « ouvert sur » une page : il se referme tout seul quand on change de page
  const [ouvertSur, setOuvertSur] = useState<string | null>(null);
  const ouvert = ouvertSur === pathname;
  const setOuvert = (v: boolean) => setOuvertSur(v ? pathname : null);
  const { nombre, pret } = usePanier();

  useEffect(() => {
    document.body.style.overflow = ouvert ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOuvertSur(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [ouvert]);

  const sur = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const actif = (l: LienNav) => sur(l.href) || (l.aussi ?? []).some(sur);

  return (
    <>
      <div className="no-print hidden bg-ink text-[0.8rem] text-white/80 md:block">
        <div className="container-x flex h-9 items-center justify-between">
          <StatutOuverture />
          <p className="flex items-center gap-5">
            <span>Diagnostic gratuit · Réparation iPhone dès 30 min</span>
            <a href={`https://www.snapchat.com/add/${entreprise.snapchat}`} className="hover:text-white" target="_blank" rel="noopener noreferrer">
              Snapchat : <strong className="text-white">{entreprise.snapchat}</strong>
            </a>
          </p>
        </div>
      </div>
      <header className="no-print sticky top-0 z-50 border-b border-line/80 bg-white/85 backdrop-blur-xl supports-[backdrop-filter]:bg-white/75">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
          Aller au contenu
        </a>
        <div className="container-x flex h-[4.25rem] items-center justify-between gap-4">
          <Logo />
          <nav aria-label="Navigation principale" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {NAVIGATION.map((l) => (
                <li key={l.href} className="group relative">
                  <Link
                    href={l.href}
                    aria-current={sur(l.href) ? "page" : undefined}
                    className={
                      l.vedette
                        ? `ml-1 mr-2 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${actif(l) ? "bg-brand text-white" : "bg-brand-soft text-brand-strong hover:bg-brand hover:text-white"}`
                        : `inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium transition-colors hover:bg-surface ${actif(l) ? "text-brand-strong" : "text-ink/80 hover:text-ink"}`
                    }
                  >
                    {l.vedette && <Sparkles className="size-4" aria-hidden />}
                    {l.nom}
                    {l.sous && <ChevronDown className="size-4 opacity-60 transition-transform group-hover:rotate-180" aria-hidden />}
                  </Link>
                  {l.sous && (
                    <div className="invisible absolute left-0 top-full z-50 pt-2 opacity-0 transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                      <ul className="min-w-60 rounded-2xl border border-line bg-white p-2 shadow-pop">
                        {l.sous.map((s) => (
                          <li key={s.href}>
                            <Link href={s.href} className="block rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink/85 hover:bg-surface hover:text-brand-strong">
                              {s.nom}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-1.5">
            <Link
              href="/panier"
              className="relative grid size-11 place-items-center rounded-full transition-colors hover:bg-surface"
              aria-label={`Panier${pret && nombre > 0 ? ` : ${nombre} article${nombre > 1 ? "s" : ""}` : " vide"}`}
            >
              <ShoppingBag className="size-[1.35rem]" aria-hidden />
              {pret && nombre > 0 && (
                <span className="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[0.7rem] font-bold leading-5 text-ink">
                  {nombre}
                </span>
              )}
            </Link>
            <Link href="/reparation-telephone-montpellier#simulateur" className="btn-accent btn-sm hidden sm:inline-flex">
              Estimer ma réparation
            </Link>
            <button
              className="grid size-11 place-items-center rounded-full hover:bg-surface lg:hidden"
              onClick={() => setOuvert(true)}
              aria-label="Ouvrir le menu"
              aria-expanded={ouvert}
              aria-controls="menu-mobile"
            >
              <Menu className="size-6" aria-hidden />
            </button>
          </div>
        </div>
      </header>
      {/* Recherche par modèle : sous l'en-tête, elle défile avec la page */}
      <div className="no-print relative z-40 border-b border-line bg-white">
        <div className="container-x py-2.5">
          <RechercheModele />
        </div>
      </div>

      {/* Menu mobile */}
      <div
        id="menu-mobile"
        className={`fixed inset-0 z-[70] lg:hidden ${ouvert ? "visible" : "invisible"}`}
        aria-hidden={!ouvert}
        inert={!ouvert}
      >
        <div
          className={`absolute inset-0 bg-ink/50 transition-opacity duration-300 ${ouvert ? "opacity-100" : "opacity-0"}`}
          onClick={() => setOuvert(false)}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className={`absolute inset-y-0 right-0 flex w-[88%] max-w-sm flex-col bg-white shadow-pop transition-transform duration-300 ease-out ${ouvert ? "translate-x-0" : "translate-x-full"}`}
        >
          <div className="flex h-[4.25rem] items-center justify-between border-b border-line px-4">
            <Logo />
            <button onClick={() => setOuvert(false)} className="grid size-11 place-items-center rounded-full hover:bg-surface" aria-label="Fermer le menu">
              <X className="size-6" aria-hidden />
            </button>
          </div>
          <nav aria-label="Navigation mobile" className="flex-1 overflow-y-auto px-4 py-4">
            <ul className="space-y-1">
              <li>
                <Link href="/" className="block rounded-xl px-4 py-3.5 text-lg font-medium hover:bg-surface" aria-current={pathname === "/" ? "page" : undefined}>
                  Accueil
                </Link>
              </li>
              {NAVIGATION.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={sur(l.href) ? "page" : undefined}
                    className={`flex items-center justify-between rounded-xl px-4 py-3.5 text-lg font-medium ${l.vedette ? "bg-brand-soft text-brand-strong" : "hover:bg-surface"} ${actif(l) ? "text-brand-strong" : ""}`}
                  >
                    {l.nom}
                    {l.vedette && <Sparkles className="size-5" aria-hidden />}
                  </Link>
                  {l.sous && (
                    <ul className="mb-2 ml-4 border-l border-line pl-2">
                      {l.sous.filter((s) => s.href !== l.href).map((s) => (
                        <li key={s.href}>
                          <Link href={s.href} onClick={() => setOuvert(false)} className="block rounded-lg px-3 py-2.5 text-[0.95rem] text-muted hover:bg-surface hover:text-ink">
                            {s.nom}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <div className="space-y-3 border-t border-line p-4">
            <StatutOuverture className="text-sm text-muted" />
            <Link href="/reparation-telephone-montpellier#simulateur" className="btn-accent w-full">Estimer ma réparation</Link>
            <Link href="/boutique" className="btn-ghost w-full">Voir la boutique</Link>
          </div>
        </div>
      </div>
    </>
  );
}
