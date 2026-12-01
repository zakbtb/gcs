import type { MetadataRoute } from "next";
import { entreprise } from "@/config/entreprise";

/** Manifeste d'application : permet d'ajouter le site à l'écran d'accueil du téléphone. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${entreprise.nomCommercial} – ${entreprise.nomComplet}`,
    short_name: entreprise.nomCommercial,
    description: "Réparation de téléphones, accessoires et iPhone reconditionnés à Montpellier.",
    start_url: "/",
    display: "standalone",
    lang: "fr",
    background_color: "#160c33",
    theme_color: "#5b2ee6",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
