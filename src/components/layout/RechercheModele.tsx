"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";

type Modele = { slug: string; nom: string; reparation: boolean };
type Marque = { id: string; nom: string; modeles: Modele[] };

const sansAccents = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Recherche par modèle : « iPhone 13 » mène à la page du modèle (réparations, protection, accessoires). */
export function RechercheModele() {
  const router = useRouter();
  const [marques, setMarques] = useState<Marque[] | null>(null);
  const [q, setQ] = useState("");
  const [ouvert, setOuvert] = useState(false);

  // La liste n'est chargée qu'à la première utilisation.
  const charger = () => {
    if (marques) return;
    fetch("/api/modeles")
      .then((r) => (r.ok ? r.json() : { marques: [] }))
      .then((d: { marques: Marque[] }) => setMarques(d.marques ?? []))
      .catch(() => setMarques([]));
  };

  const resultats = useMemo(() => {
    const mots = sansAccents(q).split(/\s+/).filter(Boolean);
    if (!marques || mots.length === 0) return [];
    return marques
      .flatMap((m) => m.modeles.map((x) => ({ ...x, marque: m.nom, texte: sansAccents(`${m.nom} ${x.nom}`) })))
      .filter((x) => mots.every((mot) => x.texte.includes(mot)))
      .sort((a, b) => a.nom.length - b.nom.length)
      .slice(0, 8);
  }, [marques, q]);

  const visible = ouvert && q.trim().length > 0;

  return (
    <form
      role="search"
      className="relative"
      onSubmit={(e) => {
        e.preventDefault();
        if (resultats[0]) {
          setOuvert(false);
          router.push(`/telephone/${resultats[0].slug}`);
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOuvert(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOuvert(false);
      }}
    >
      <label htmlFor="recherche-modele" className="sr-only">Rechercher mon téléphone</label>
      <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
      <input
        id="recherche-modele"
        type="search"
        autoComplete="off"
        placeholder="Mon téléphone : iPhone 13, Galaxy S23, Redmi Note 13…"
        value={q}
        onFocus={() => {
          charger();
          setOuvert(true);
        }}
        onChange={(e) => {
          setQ(e.target.value);
          setOuvert(true);
        }}
        className="block min-h-12 w-full rounded-full border border-line bg-surface py-2.5 pl-12 pr-4 text-base text-ink placeholder:text-subtle focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/15"
      />
      {visible && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 rounded-2xl border border-line bg-white p-2 shadow-pop">
          {!marques && <p className="px-3.5 py-3 text-sm text-muted">Recherche…</p>}
          {marques && resultats.length === 0 && (
            <p className="px-3.5 py-3 text-sm text-muted">
              Modèle introuvable. <Link href="/telephone" className="font-semibold text-brand underline underline-offset-2" onClick={() => setOuvert(false)}>Voir toutes les marques</Link>
            </p>
          )}
          {resultats.length > 0 && (
            <ul>
              {resultats.map((r) => (
                <li key={r.slug}>
                  <Link
                    href={`/telephone/${r.slug}`}
                    onClick={() => setOuvert(false)}
                    className="flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-[0.95rem] font-medium text-ink hover:bg-surface hover:text-brand-strong"
                  >
                    <span>{r.nom} <span className="font-normal text-muted">· {r.marque}</span></span>
                    <span className="shrink-0 text-xs font-semibold text-brand">{r.reparation ? "Prix en ligne" : "Devis gratuit"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}
