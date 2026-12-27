import { NextResponse } from "next/server";
import { z } from "zod";
import { creerRdv } from "@/lib/rdv";
import { demoAutorise, stripeActif } from "@/lib/stripe";

const schema = z.object({
  modeleId: z.string().max(100),
  reparationId: z.string().max(100),
  qualite: z.string().max(100).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choisissez un jour"),
  heure: z.string().regex(/^\d{2}:\d{2}$/, "Choisissez une heure"),
  mode: z.enum(["total", "acompte"]),
  codePromo: z.string().trim().max(30).optional(),
  client: z.object({
    prenom: z.string().trim().min(1, "Indiquez votre prénom").max(80),
    nom: z.string().trim().min(1, "Indiquez votre nom").max(80),
    email: z.email("Adresse e-mail invalide").max(200),
    telephone: z.string().trim().min(8, "Indiquez un numéro de téléphone valide").max(30).regex(/^[+0-9 ().-]+$/, "Numéro de téléphone invalide"),
  }),
  note: z.string().trim().max(1000).optional(),
  cgv: z.literal(true, { error: "Vous devez accepter les conditions de réparation" }),
});

/** Réserve un créneau de réparation et crée le paiement (total ou acompte). */
export async function POST(req: Request) {
  if (!stripeActif() && !demoAutorise()) {
    return NextResponse.json({ ok: false, erreur: "Le paiement en ligne n'est pas encore activé. Appelez-nous pour prendre rendez-vous." }, { status: 503 });
  }
  const r = schema.safeParse(await req.json().catch(() => null));
  if (!r.success) {
    const champs: Record<string, string> = {};
    for (const i of r.error.issues) champs[String(i.path[i.path.length - 1])] ??= i.message;
    return NextResponse.json({ ok: false, erreur: "Merci de vérifier les champs indiqués.", champs }, { status: 422 });
  }
  const res = await creerRdv({ ...r.data, note: r.data.note || undefined, codePromo: r.data.codePromo || undefined, fournisseur: stripeActif() ? "stripe" : "demo" });
  if (!res.ok) return NextResponse.json({ ok: false, erreur: res.erreur }, { status: 409 });
  return NextResponse.json({ ok: true, id: res.commande.id, token: res.commande.token });
}
