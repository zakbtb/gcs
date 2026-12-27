import { NextResponse } from "next/server";
import { z } from "zod";
import { prixReparation, remiseCodePromo } from "@/lib/rdv";

const schema = z.object({ code: z.string().trim().min(1).max(30), modeleId: z.string().max(100), reparationId: z.string().max(100), qualite: z.string().max(100).optional() });

/** Vérifie un code promo pour une réparation et renvoie la remise (jamais le détail du prix). */
export async function POST(req: Request) {
  const r = schema.safeParse(await req.json().catch(() => null));
  if (!r.success) return NextResponse.json({ ok: false, erreur: "Indiquez un code." }, { status: 400 });
  const p = await prixReparation(r.data.modeleId, r.data.reparationId, r.data.qualite);
  if (!p) return NextResponse.json({ ok: false, erreur: "Choisissez d'abord votre réparation." }, { status: 404 });
  const remise = remiseCodePromo(r.data.code, r.data.reparationId, p.modele.nom);
  if (remise == null) return NextResponse.json({ ok: false, erreur: "Ce code promo n'est pas valable." });
  if (remise === 0) return NextResponse.json({ ok: false, erreur: "Ce code promo ne s'applique pas à cette réparation." });
  return NextResponse.json({ ok: true, code: r.data.code.toUpperCase(), remise: Math.min(remise, p.prix) });
}
