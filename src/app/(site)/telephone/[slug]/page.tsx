import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { CarteProduit } from "@/components/boutique/CarteProduit";
import { HeroPage } from "@/components/ui/Section";
import { JsonLd } from "@/components/ui/JsonLd";
import { boutique, hydrogel } from "@/config/entreprise";
import { connecteur } from "@/lib/compatibles";
import { prixCourt } from "@/lib/format";
import { trouverModele } from "@/lib/modeles";
import { getCatalogue } from "@/lib/produits";
import { arianeJsonLd, meta } from "@/lib/seo";
import { getTarifs } from "@/lib/tarifs";
import type { PrixReparation, Produit } from "@/lib/types";
import { lienWhatsApp } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

/** 59 → « 59 € » ; plusieurs qualités → « dès 59 € » ; pas de prix → « Sur devis ». */
function libellePrix(p: PrixReparation | undefined): string {
  if (p === null || p === undefined) return "Sur devis";
  if (typeof p === "number") return prixCourt(p);
  const valeurs = Object.values(p);
  return valeurs.length > 0 ? `dès ${prixCourt(Math.min(...valeurs))}` : "Sur devis";
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const trouve = trouverModele(await getTarifs(), slug);
  if (!trouve) return { title: "Modèle introuvable" };
  return meta({
    titre: `${trouve.modele.nom} : réparation et protection`,
    description: `${trouve.modele.nom} à Montpellier : ${trouve.tarif ? "prix de réparation affichés" : "devis de réparation gratuit"}, film hydrogel sur mesure et accessoires chez GCS.`,
    chemin: `/telephone/${slug}`,
  });
}

export default async function PageModele({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [tarifs, catalogue] = await Promise.all([getTarifs(), getCatalogue()]);
  const trouve = trouverModele(tarifs, slug);
  if (!trouve) notFound();
  const { marque, modele, tarif } = trouve;

  const actifs = catalogue.produits.filter((p) => p.actif);
  const nomCat = Object.fromEntries(catalogue.categories.map((c) => [c.id, c.nom]));
  const reconditionnes = actifs.filter((p) => p.appareil?.modele === modele.nom).sort((a, b) => a.prix - b.prix).slice(0, 4);

  // Accessoires : uniquement quand le connecteur du modèle est connu (iPhone et iPad).
  const conn = connecteur(modele.nom);
  const moinsChers = (l: Produit[], n: number) => [...l].sort((a, b) => a.prix - b.prix).slice(0, n);
  // Chargeur USB-C 20 W et câble qui va avec : USB-C vers Lightning ou USB-C vers USB-C.
  const accessoires = conn
    ? [
        ...moinsChers(actifs.filter((p) => p.categorie === "chargeurs" && /usb-c/i.test(p.nom) && /20 ?w/i.test(p.nom)), 2),
        ...moinsChers(actifs.filter((p) => p.categorie === "cables" && (conn === "Lightning" ? /usb-c vers lightning/i.test(p.nom) : /usb-c vers usb-c/i.test(p.nom))), 2),
      ]
    : [];

  const reparations = tarif ? Object.entries(tarifs.reparations).map(([id, r]) => ({ id, nom: r.nom, duree: r.duree, prix: libellePrix(tarif.prix[id]) })) : [];
  const ariane = [
    { nom: "Accueil", href: "/" },
    { nom: "Marques", href: "/telephone" },
    { nom: marque.nom, href: `/telephone#${marque.id}` },
    { nom: modele.nom, href: `/telephone/${modele.slug}` },
  ];

  return (
    <>
      <JsonLd data={arianeJsonLd(ariane)} />
      <HeroPage
        ariane={[{ nom: "Accueil", href: "/" }, { nom: "Marques", href: "/telephone" }, { nom: marque.nom, href: `/telephone#${marque.id}` }, { nom: modele.nom }]}
        surtitre={marque.nom}
        titre={modele.nom}
        texte={`Tout ce que GCS propose pour votre ${modele.nom} à Montpellier : réparation, protection d'écran et accessoires.`}
      >
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Link href="/reparation-telephone-montpellier#rendez-vous" className="btn-accent">Prendre rendez-vous</Link>
          <a href="#protection" className="btn-ghost-dark">Protéger mon écran</a>
        </div>
      </HeroPage>

      <div className="container-x space-y-16 py-14 sm:py-20">
        <section aria-labelledby="t-reparation">
          <h2 id="t-reparation" className="text-2xl font-semibold sm:text-3xl">Réparer mon {modele.nom}</h2>
          {tarif ? (
            <>
              <p className="mt-3 text-muted">Prix TTC, pièce et main-d&apos;œuvre incluses. Garantie {boutique.garantieReparationMois} mois. Diagnostic gratuit.</p>
              <ul className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {reparations.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-4 rounded-xl border border-line bg-white px-4 py-3.5">
                    <span>
                      <span className="block font-semibold">{r.nom}</span>
                      <span className="block text-sm text-muted">{r.duree}</span>
                    </span>
                    <strong className="shrink-0 font-display text-lg text-brand-strong">{r.prix}</strong>
                  </li>
                ))}
              </ul>
              <Link href="/reparation-telephone-montpellier#simulateur" className="mt-6 inline-flex items-center gap-1 font-semibold text-brand">
                Voir le détail dans le simulateur <ArrowRight className="size-4" aria-hidden />
              </Link>
            </>
          ) : (
            <div className="mt-6 rounded-2xl border border-line bg-white p-6">
              <p className="font-semibold">Devis gratuit pour ce modèle.</p>
              <p className="mt-2 text-muted">Dites-nous la panne : nous vous annonçons le prix TTC avant toute réparation. Garantie {boutique.garantieReparationMois} mois.</p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <a href={lienWhatsApp(`Bonjour GCS, je souhaite un devis de réparation pour un ${modele.nom}.`)} target="_blank" rel="noopener noreferrer" className="btn-brand">Demander un devis sur WhatsApp</a>
                <Link href="/reparation-telephone-montpellier#rendez-vous" className="btn-ghost">Prendre rendez-vous</Link>
              </div>
            </div>
          )}
        </section>

        <section id="protection" className="scroll-mt-24" aria-labelledby="t-protection">
          <h2 id="t-protection" className="text-2xl font-semibold sm:text-3xl">Protéger mon écran</h2>
          <p className="mt-3 text-muted">Film hydrogel découpé sur mesure pour le {modele.nom}, posé en boutique en quelques minutes.</p>
          <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
            {hydrogel.types.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-4 rounded-xl border border-line bg-white px-4 py-3.5">
                <span>
                  <span className="block font-semibold">Hydrogel {t.nom.toLowerCase()}</span>
                  <span className="block text-sm text-muted">{t.detail}</span>
                </span>
                <strong className="shrink-0 font-display text-lg text-brand-strong">{prixCourt(t.prix)}</strong>
              </li>
            ))}
          </ul>
          <Link href="/boutique/protection-hydrogel" className="btn-brand mt-6">Choisir ma protection</Link>
        </section>

        {reconditionnes.length > 0 && (
          <section aria-labelledby="t-reco">
            <h2 id="t-reco" className="text-2xl font-semibold sm:text-3xl">{modele.nom} reconditionné</h2>
            <p className="mt-3 text-muted">Testés et garantis {boutique.garantieReconditionneMois} mois.</p>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {reconditionnes.map((p) => <CarteProduit key={p.id} produit={p} nomCategorie={nomCat[p.categorie]} />)}
            </div>
          </section>
        )}

        {accessoires.length > 0 && (
          <section aria-labelledby="t-accessoires">
            <h2 id="t-accessoires" className="text-2xl font-semibold sm:text-3xl">Chargeurs et câbles compatibles</h2>
            <p className="mt-3 text-muted">Sélection pour le connecteur {conn} du {modele.nom}.</p>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {accessoires.map((p) => <CarteProduit key={p.id} produit={p} nomCategorie={nomCat[p.categorie]} />)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
