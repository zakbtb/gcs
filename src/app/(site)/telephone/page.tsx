import Link from "next/link";
import { HeroPage } from "@/components/ui/Section";
import { JsonLd } from "@/components/ui/JsonLd";
import { indexModeles } from "@/lib/modeles";
import { getTarifs } from "@/lib/tarifs";
import { arianeJsonLd, meta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = meta({
  titre: "Votre téléphone par marque et modèle",
  description:
    "Choisissez la marque et le modèle de votre téléphone : prix de réparation, protection d'écran hydrogel et accessoires chez GCS à Montpellier.",
  chemin: "/telephone",
});

export default async function PageMarques() {
  const marques = indexModeles(await getTarifs());
  const ariane = [{ nom: "Accueil", href: "/" }, { nom: "Marques", href: "/telephone" }];

  return (
    <>
      <JsonLd data={arianeJsonLd(ariane)} />
      <HeroPage
        ariane={[{ nom: "Accueil", href: "/" }, { nom: "Marques" }]}
        surtitre="Toutes les marques"
        titre="Trouvez votre téléphone"
        texte="Choisissez votre modèle : vous voyez ce que nous proposons pour lui, de la réparation à la protection d'écran."
      >
        <ul className="mt-9 flex flex-wrap gap-2.5">
          {marques.map((m) => (
            <li key={m.id}>
              <a href={`#${m.id}`} className="inline-flex min-h-11 items-center rounded-full border border-white/15 bg-white/[0.06] px-4 text-sm font-semibold hover:bg-white/15">
                {m.nom}
              </a>
            </li>
          ))}
        </ul>
      </HeroPage>

      <div className="container-x space-y-14 py-14 sm:py-20">
        {marques.map((m) => (
          <section key={m.id} id={m.id} className="scroll-mt-24" aria-labelledby={`marque-${m.id}`}>
            <h2 id={`marque-${m.id}`} className="text-2xl font-semibold sm:text-3xl">{m.nom}</h2>
            <ul className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {m.modeles.map((x) => (
                <li key={x.slug}>
                  <Link href={`/telephone/${x.slug}`} className="flex h-full min-h-12 items-center rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink">
                    {x.nom}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p className="text-muted">
          Votre modèle n&apos;est pas dans la liste ? <Link href="/contact" className="font-semibold text-brand underline underline-offset-2">Écrivez-nous</Link>, nous réparons la plupart des smartphones.
        </p>
      </div>
    </>
  );
}
