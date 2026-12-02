import { Ghost } from "lucide-react";
import { prixCourt } from "@/lib/format";
import { lienWhatsApp } from "@/lib/whatsapp";

/** Prix TTC du déblocage Snapchat (erreur SS06). Facturé uniquement si Snapchat se rouvre. */
export const PRIX_DEBLOCAGE_SNAP = 35;

/** Bannière du service de déblocage Snapchat SS06 (haut de l'accueil et de la page réparation). */
export function BanniereSnap() {
  return (
    <a
      href={lienWhatsApp("Bonjour GCS, mon Snapchat affiche l'erreur SS06. Pouvez-vous le débloquer ?")}
      target="_blank"
      rel="noopener noreferrer"
      className="group block bg-ink-2 text-white"
      aria-label="Déblocage Snapchat erreur SS06 : nous écrire sur WhatsApp"
    >
      <div className="container-x flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm sm:text-[0.95rem]">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-bold tracking-wide text-ink">
          <Ghost className="size-3.5" aria-hidden /> NOUVEAU
        </span>
        <span className="font-semibold">Snapchat bloqué, erreur SS06 ? On s&apos;en occupe en boutique.</span>
        <span className="whitespace-nowrap">
          <strong className="font-display text-base text-accent">{prixCourt(PRIX_DEBLOCAGE_SNAP)}</strong> TTC
        </span>
        <span className="text-white/80">Vous ne payez que si Snapchat se rouvre.</span>
        <span className="ml-auto hidden font-semibold underline-offset-4 group-hover:underline sm:inline">Nous écrire sur WhatsApp →</span>
      </div>
    </a>
  );
}
