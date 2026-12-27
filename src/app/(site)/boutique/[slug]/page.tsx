import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AchatProduit } from "@/components/boutique/AchatProduit";
import { CarteProduit } from "@/components/boutique/CarteProduit";
import { FilAriane } from "@/components/ui/Section";
import { JsonLd } from "@/components/ui/JsonLd";
import { boutique, entreprise, hydrogel } from "@/config/entreprise";
import { getCatalogue, getProduit, stockTotal } from "@/lib/produits";
import { arianeJsonLd, meta } from "@/lib/seo";
import { prix, prixCourt } from "@/lib/format";
import { accessoiresCompatibles } from "@/lib/compatibles";
import { panierOuvert, paiementSuspendu, venteProduitsOuverte } from "@/lib/stripe";
import Link from "next/link";
import { Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduit(slug);
  if (!p || !p.actif) return { title: "Produit introuvable" };
  // Titre court pour Google (environ 60 caractères affichés) : « … reconditionné – 179,00 € | GCS »
  const titre = `${p.nom.replace(/ – Reconditionné Grade \S+$/, " reconditionné")} – ${prix(p.prix)}`;
  const base = meta({
    titre,
    description: `${p.description} Livraison ou retrait gratuit à Montpellier.`.slice(0, 160),
    chemin: `/boutique/${p.slug}`,
    image: p.images[0],
  });
  return titre.length > 52 ? { ...base, title: { absolute: `${titre} | GCS` } } : base;
}

export default async function PageProduit({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [produit, catalogue] = await Promise.all([getProduit(slug), getCatalogue()]);
  // Anciens téléphones du catalogue fournisseur (retirés le 27/12/2026) : on renvoie vers les téléphones en vente.
  if (!produit && /-gcs-\d{3}$/.test(slug)) redirect("/telephones-reconditionnes");
  if (!produit) notFound();
  // Produit retiré (indisponible chez le fournisseur) : on renvoie vers son rayon plutôt qu'une page d'erreur.
  // Redirection temporaire : le produit peut revenir au prochain import du catalogue.
  if (!produit.actif) redirect(produit.appareil ? "/telephones-reconditionnes" : "/boutique");

  const categorie = catalogue.categories.find((c) => c.id === produit.categorie);
  const similaires = catalogue.produits
    .filter((p) => p.actif && p.id !== produit.id && p.categorie === produit.categorie)
    .sort((a, b) => (produit.appareil ? Math.abs(a.prix - produit.prix) - Math.abs(b.prix - produit.prix) : 0))
    .concat(produit.appareil ? [] : catalogue.produits.filter((p) => p.actif && p.id !== produit.id && p.categorie !== produit.categorie && p.misEnAvant && !p.appareil))
    .slice(0, 4);
  const compatibles = accessoiresCompatibles(produit, catalogue.produits);
  const estTelephone = produit.categorie === "smartphones";
  const livraisonTexte = produit.surCommande
    ? `Livraison ${prix(boutique.livraison.prix)}${boutique.livraison.gratuiteDes ? `, offerte dès ${prixCourt(boutique.livraison.gratuiteDes)} d'achat` : ""}`
    : boutique.livraison.gratuiteDes
    ? `Livraison ${prix(boutique.livraison.prix)}, offerte dès ${prixCourt(boutique.livraison.gratuiteDes)} d'achat`
    : `Livraison ${prix(boutique.livraison.prix)}`;

  const ariane = [
    { nom: "Accueil", href: "/" },
    { nom: "Boutique", href: "/boutique" },
    ...(categorie
      ? [{ nom: categorie.nom, href: produit.appareil ? `/boutique?categorie=${categorie.id}#telephones` : `/boutique?acc-categorie=${categorie.id}#accessoires` }]
      : []),
    { nom: produit.nom, href: `/boutique/${produit.slug}` },
  ];

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: produit.nom,
          description: produit.descriptionLongue,
          image: produit.images.map((i) => `${entreprise.siteUrl}${i}`),
          brand: { "@type": "Brand", name: produit.marque },
          sku: produit.id,
          offers: {
            "@type": "Offer",
            url: `${entreprise.siteUrl}/boutique/${produit.slug}`,
            priceCurrency: "EUR",
            price: produit.prix,
            availability: produit.surCommande
              ? (produit.enMagasin ?? 0) > 0 ? "https://schema.org/InStock" : "https://schema.org/BackOrder"
              : stockTotal(produit) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            itemCondition: !produit.appareil || produit.appareil.etat === "Neuf" ? "https://schema.org/NewCondition" : produit.appareil.etat === "Reconditionné" ? "https://schema.org/RefurbishedCondition" : "https://schema.org/UsedCondition",
            seller: { "@id": `${entreprise.siteUrl}/#entreprise` },
          },
        }}
      />
      <JsonLd data={arianeJsonLd(ariane)} />

      <div className="container-x py-6 text-muted">
        <FilAriane items={ariane.map((a, i) => (i === ariane.length - 1 ? { nom: a.nom } : a))} />
      </div>

      <section className="container-x pb-16">
        <AchatProduit produit={produit} livraisonTexte={livraisonTexte} paiementEnLigne={panierOuvert()} paiementBientot={paiementSuspendu()} />
      </section>

      <section className="bg-white py-16" aria-labelledby="t-details">
        <div className="container-x grid gap-10 lg:grid-cols-2">
          <div>
            <h2 id="t-details" className="text-2xl font-semibold">Description</h2>
            <p className="mt-4 leading-relaxed text-ink/85">{produit.descriptionLongue}</p>
            {produit.compatibilite.length > 0 && (
              <>
                <h3 className="mt-8 text-lg font-semibold">Compatibilité</h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {produit.compatibilite.map((c) => <li key={c} className="rounded-full bg-surface px-3 py-1.5 text-sm">{c}</li>)}
                </ul>
              </>
            )}
          </div>
          <div>
            <h2 className="text-2xl font-semibold">Caractéristiques</h2>
            <dl className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line">
              {Object.entries(produit.caracteristiques).map(([k, v]) => (
                <div key={k} className="grid grid-cols-2 gap-4 px-4 py-3 text-sm">
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {(compatibles.length > 0 || estTelephone) && (
        <section className="py-16" aria-labelledby="t-compatibles">
          <div className="container-x">
            <h2 id="t-compatibles" className="text-2xl font-semibold sm:text-3xl">Accessoires compatibles</h2>
            <p className="mt-2 text-muted">Choisis pour {produit.appareil?.modele ?? "cet appareil"}, à commander en même temps.</p>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {estTelephone && (
                <Link href="/boutique/protection-hydrogel" className="flex flex-col justify-between rounded-2xl bg-brand p-5 text-white transition-transform hover:-translate-y-0.5">
                  <span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-ink"><Sparkles className="size-3.5" aria-hidden /> PROMO</span>
                    <span className="mt-3 block font-display text-lg font-semibold leading-snug">Protection d&apos;écran hydrogel</span>
                    <span className="mt-1 block text-sm text-white/80">Déjà offerte avec ce téléphone. Une deuxième, en anti-espion ?</span>
                  </span>
                  <span className="mt-4 font-display text-lg font-bold">dès {prix(hydrogel.types[0].prix)}</span>
                </Link>
              )}
              {compatibles.map((p) => (
                <CarteProduit key={p.id} produit={p} nomCategorie={catalogue.categories.find((c) => c.id === p.categorie)?.nom} />
              ))}
            </div>
          </div>
        </section>
      )}

      {similaires.length > 0 && (
        <section className={`py-16 ${compatibles.length > 0 || estTelephone ? "bg-white" : ""}`} aria-labelledby="t-similaires">
          <div className="container-x">
            <h2 id="t-similaires" className="text-2xl font-semibold sm:text-3xl">Vous aimerez aussi</h2>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {similaires.map((p) => (
                <CarteProduit key={p.id} produit={p} nomCategorie={catalogue.categories.find((c) => c.id === p.categorie)?.nom} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
