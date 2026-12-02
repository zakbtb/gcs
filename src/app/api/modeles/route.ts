import { indexModeles } from "@/lib/modeles";
import { getTarifs } from "@/lib/tarifs";

export const dynamic = "force-dynamic";

/** Liste des marques et modèles, lue par la recherche de l'en-tête. */
export async function GET() {
  const tarifs = await getTarifs();
  return Response.json({ marques: indexModeles(tarifs) }, { headers: { "Cache-Control": "public, max-age=300" } });
}
