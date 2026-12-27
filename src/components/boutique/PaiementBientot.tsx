import { Clock, MessageCircle, Phone, Store } from "lucide-react";
import { entreprise } from "@/config/entreprise";
import { lienWhatsApp } from "@/lib/whatsapp";

/** Affiché à la place du paiement tant que le paiement en ligne est suspendu (boutique.paiementEnLigneSuspendu). */
export function PaiementBientot({ sombre = false, produit }: { sombre?: boolean; produit?: string }) {
  const lien = sombre ? "text-white" : "text-brand";
  return (
    <div className={`mt-4 rounded-2xl p-4 text-sm ${sombre ? "bg-white/10 text-white" : "border border-line bg-white"}`}>
      <p className="flex items-center gap-2 font-semibold"><Clock className="size-5 shrink-0" aria-hidden /> Paiement en ligne : bientôt disponible</p>
      <p className={`mt-1.5 flex gap-2 ${sombre ? "text-white/80" : "text-muted"}`}>
        <Store className="mt-0.5 size-4 shrink-0" aria-hidden />
        En attendant, retrouvez {produit ? "cet article" : "nos articles"} à la boutique : {entreprise.adresse.rue}, {entreprise.adresse.codePostal} {entreprise.adresse.ville}.
      </p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 font-semibold">
        <a href={`tel:${entreprise.telephoneLien}`} className={`inline-flex items-center gap-1.5 ${lien}`}><Phone className="size-4" aria-hidden /> {entreprise.telephone}</a>
        <a href={lienWhatsApp(`Bonjour GCS, j'ai une question${produit ? ` sur : ${produit}` : ""}`)} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1.5 ${lien}`}>
          <MessageCircle className="size-4" aria-hidden /> Une question ? WhatsApp
        </a>
      </div>
    </div>
  );
}
