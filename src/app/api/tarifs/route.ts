import { getTarifs } from "@/lib/tarifs";

export const dynamic = "force-dynamic";

/** Grille publique des prix de réparation (la même que le simulateur), lue par le générateur de posts. */
export async function GET() {
  const t = await getTarifs();
  return Response.json({ reparations: t.reparations, marques: t.marques }, { headers: { "Cache-Control": "public, max-age=300" } });
}
