import { MessageCircle, Phone } from "lucide-react";
import { entreprise } from "@/config/entreprise";
import { lienWhatsApp } from "@/lib/whatsapp";

/** Affiché sur le panier et la commande tant que la vente en ligne des produits n'est pas ouverte */
export function AvisVenteFermee() {
  return (
    <div className="card p-6">
      <p className="font-semibold text-ink">Les téléphones et accessoires se réservent sur WhatsApp ou par téléphone.</p>
      <p className="mt-2 text-muted">
        Nous vérifions la disponibilité avec vous avant tout paiement. Les réparations et rendez-vous, eux, se paient directement sur le site.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <a href={lienWhatsApp("Bonjour, je souhaite réserver un article vu sur gcs34.fr.")} className="btn-accent" target="_blank" rel="noopener noreferrer">
          <MessageCircle className="size-5" aria-hidden /> Réserver sur WhatsApp
        </a>
        <a href={`tel:${entreprise.telephoneLien}`} className="btn-ghost">
          <Phone className="size-5" aria-hidden /> {entreprise.telephone}
        </a>
      </div>
    </div>
  );
}
