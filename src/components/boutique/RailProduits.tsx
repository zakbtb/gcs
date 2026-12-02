import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Produit } from "@/lib/types";
import { CarteProduit } from "./CarteProduit";

/** Rangée de produits qui défile à l'horizontale, avec un lien vers la catégorie. */
export function RailProduits({ titre, href, produits, nomCategorie }: { titre: string; href: string; produits: Produit[]; nomCategorie: Record<string, string> }) {
  if (produits.length === 0) return null;
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <h3 className="text-xl font-semibold sm:text-2xl">{titre}</h3>
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand">
          Tout voir <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      <ul className="-mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:gap-5 sm:px-0">
        {produits.map((p) => (
          <li key={p.id} className="flex w-[46%] min-w-0 shrink-0 snap-start sm:w-56 lg:w-60">
            <div className="w-full"><CarteProduit produit={p} nomCategorie={nomCategorie[p.categorie]} /></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
