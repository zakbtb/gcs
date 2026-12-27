import { PagePanier } from "./PagePanier";
import { boutique } from "@/config/entreprise";
import { meta } from "@/lib/seo";
import { panierOuvert, paiementSuspendu, venteProduitsOuverte } from "@/lib/stripe";
import { AvisVenteFermee } from "@/components/boutique/AvisVenteFermee";

export const dynamic = "force-dynamic";

export const metadata = meta({ titre: "Mon panier", description: "Votre panier GCS.", chemin: "/panier", indexer: false });

export default function Panier() {
  return (
    <section className="container-x py-10 sm:py-14">
      <h1 className="mb-8 text-3xl font-semibold sm:text-4xl">Mon panier</h1>
      {panierOuvert() ? <PagePanier seuilGratuit={boutique.livraison.gratuiteDes} reservation={paiementSuspendu()} /> : <AvisVenteFermee />}
    </section>
  );
}
