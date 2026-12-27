"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { CalendarCheck, Loader2, Lock } from "lucide-react";
import { prixCourt } from "@/lib/format";
import { heuresPossibles, type JourPlanning, type Occupation } from "@/lib/rdv-format";

export type ChoixReparation = {
  marque: string; modeleId: string; modele: string; reparationId: string; reparation: string; duree: number;
  qualite: string; prix: number; acompte: number; enStock?: boolean;
};

const Etape = ({ n, titre, children }: { n: number; titre: string; children: React.ReactNode }) => (
  <fieldset className="min-w-0 rounded-3xl bg-white p-5 ring-1 ring-line sm:p-7">
    <legend className="sr-only">{titre}</legend>
    <p className="flex items-center gap-3 font-display text-lg font-semibold" aria-hidden>
      <span className="grid size-8 place-items-center rounded-full bg-ink text-sm text-white">{n}</span> {titre}
    </p>
    <div className="mt-5">{children}</div>
  </fieldset>
);

export function Reservation({ choix, planning, pas, capacite, initial, sansPaiement = false }: { choix: ChoixReparation[]; planning: { jours: JourPlanning[]; occupations: Occupation[]; surCommande?: { date: string; min: number } }; pas: number; capacite: number; sansPaiement?: boolean; initial: { modeleId?: string; reparationId?: string; qualite?: string } }) {
  const router = useRouter();
  const modeles = useMemo(() => {
    const m = new Map<string, { id: string; nom: string }[]>();
    for (const c of choix) if (!m.get(c.marque)?.some((x) => x.id === c.modeleId)) m.set(c.marque, [...(m.get(c.marque) ?? []), { id: c.modeleId, nom: c.modele }]);
    return [...m.entries()];
  }, [choix]);
  const existe = (mo?: string, re?: string) => choix.some((c) => c.modeleId === mo && (!re || c.reparationId === re));
  const [modeleId, setModeleId] = useState(existe(initial.modeleId) ? initial.modeleId! : "");
  const [repId, setRepId] = useState(existe(initial.modeleId, initial.reparationId) ? initial.reparationId! : "");
  const [qualite, setQualite] = useState(initial.qualite ?? "");
  const options = choix.filter((c) => c.modeleId === modeleId && c.reparationId === repId);
  const choisi = options.find((c) => c.qualite === qualite) ?? options[0];
  const reparations = [...new Map(choix.filter((c) => c.modeleId === modeleId).map((c) => [c.reparationId, c.reparation])).entries()];

  // Créneaux libres pour la durée de la réparation choisie (30 min tant que rien n'est choisi)
  // Pièce sur commande : pas de créneau avant son arrivée
  const limite = choisi?.enStock === false ? planning.surCommande : undefined;
  const creneaux = planning.jours
    .filter((j) => !limite || j.date >= limite.date)
    .map((j) => (limite && j.date === limite.date ? { ...j, debutMin: Math.max(j.debutMin, limite.min) } : j))
    .map((j) => ({ ...j, creneaux: heuresPossibles(j, planning.occupations, choisi?.duree ?? 30, pas, capacite) }))
    .filter((j) => j.creneaux.length);
  const premierJour = creneaux.find((j) => j.creneaux.some((c) => c.libre))?.date ?? "";
  const [dateChoisie, setDate] = useState("");
  const [heureChoisie, setHeure] = useState("");
  const date = creneaux.some((j) => j.date === dateChoisie) ? dateChoisie : premierJour;
  const jour = creneaux.find((j) => j.date === date);
  // Si la réparation change et que l'heure choisie n'est plus libre pour sa durée, on la retire
  const heure = jour?.creneaux.find((c) => c.heure === heureChoisie)?.libre ? heureChoisie : "";
  const [mode, setMode] = useState<"acompte" | "total">("acompte");
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const resume = useRef<HTMLParagraphElement>(null);
  // Code promo : vérifié par le serveur, qui renvoie seulement la remise
  const [codeSaisi, setCodeSaisi] = useState("");
  const [promo, setPromo] = useState<{ code: string; remise: number; pour: string } | null>(null);
  const [promoMsg, setPromoMsg] = useState("");
  const clePromo = choisi ? `${choisi.modeleId}|${choisi.reparationId}|${choisi.qualite}` : "";
  const remise = promo && promo.pour === clePromo ? promo.remise : 0;
  const prixFinal = choisi ? Math.round((choisi.prix - remise) * 100) / 100 : 0;
  const acompteFinal = choisi ? Math.min(choisi.acompte, prixFinal) : 0;
  const acompteUtile = !sansPaiement && choisi && acompteFinal < prixFinal;

  async function appliquerCode() {
    if (!choisi || !codeSaisi.trim()) return;
    setPromoMsg("");
    try {
      const res = await fetch("/api/rdv/code", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: codeSaisi, modeleId: choisi.modeleId, reparationId: choisi.reparationId, qualite: choisi.qualite || undefined }) });
      const r = await res.json();
      if (r.ok) { setPromo({ code: r.code, remise: r.remise, pour: clePromo }); setPromoMsg(`Code ${r.code} appliqué : -${prixCourt(r.remise)}`); }
      else { setPromo(null); setPromoMsg(r.erreur ?? "Ce code promo n'est pas valable."); }
    } catch { setPromoMsg("Connexion impossible, réessayez."); }
  }

  async function envoyer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const v = (k: string) => String(fd.get(k) ?? "").trim();
    const err: Record<string, string> = {};
    if (!choisi) err.reparation = "Choisissez votre téléphone et la réparation.";
    if (!heure) err.heure = "Choisissez un jour et une heure.";
    if (!v("prenom")) err.prenom = "Indiquez votre prénom.";
    if (!v("nom")) err.nom = "Indiquez votre nom.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))) err.email = "Indiquez une adresse e-mail valide.";
    if (v("telephone").replace(/\D/g, "").length < 9) err.telephone = "Indiquez un numéro de téléphone valide.";
    if (!fd.get("cgv")) err.cgv = "Vous devez accepter les conditions de réparation.";
    setErreurs(err);
    if (Object.keys(err).length) {
      setErreur(`Merci de compléter ${Object.keys(err).length} champ${Object.keys(err).length > 1 ? "s" : ""}.`);
      setTimeout(() => resume.current?.focus(), 0);
      return;
    }
    setEnvoi(true);
    setErreur("");
    try {
      const res = await fetch("/api/rdv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modeleId, reparationId: repId, qualite: choisi!.qualite || undefined, date, heure, mode: acompteUtile ? mode : "total", codePromo: remise ? promo!.code : undefined,
          client: { prenom: v("prenom"), nom: v("nom"), email: v("email"), telephone: v("telephone") }, note: v("note") || undefined, cgv: true,
        }),
      });
      const r = await res.json();
      if (!r.ok) {
        setErreurs(r.champs ?? {});
        setErreur(r.erreur ?? "La réservation n'a pas abouti, réessayez.");
        if (res.status === 409) { setHeure(""); router.refresh(); }
        setEnvoi(false);
        setTimeout(() => resume.current?.focus(), 0);
        return;
      }
      router.push(`/commande/${r.sansPaiement ? "confirmation" : "paiement"}?commande=${encodeURIComponent(r.id)}&t=${encodeURIComponent(r.token)}`);
    } catch {
      setErreur("Connexion impossible. Vérifiez votre réseau et réessayez.");
      setEnvoi(false);
    }
  }

  const champ = (nom: string, label: string, type = "text", auto?: string) => (
    <div>
      <label htmlFor={`rdv-${nom}`} className="field-label">{label}</label>
      <input id={`rdv-${nom}`} name={nom} type={type} autoComplete={auto} className="field" aria-invalid={Boolean(erreurs[nom])} aria-describedby={erreurs[nom] ? `rdv-${nom}-err` : undefined} />
      {erreurs[nom] && <p id={`rdv-${nom}-err`} className="field-error">{erreurs[nom]}</p>}
    </div>
  );

  return (
    <form onSubmit={envoyer} noValidate className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div className="min-w-0 space-y-6">
        <Etape n={1} titre="Votre réparation">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rdv-modele" className="field-label">Mon téléphone</label>
              <select id="rdv-modele" className="field" value={modeleId} onChange={(e) => (setModeleId(e.target.value), setRepId(""), setQualite(""))}>
                <option value="">Choisir le modèle…</option>
                {modeles.map(([marque, ms]) => (
                  <optgroup key={marque} label={marque}>{ms.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}</optgroup>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rdv-reparation" className="field-label">La réparation</label>
              <select id="rdv-reparation" className="field" value={repId} disabled={!modeleId} onChange={(e) => (setRepId(e.target.value), setQualite(""))} aria-invalid={Boolean(erreurs.reparation)}>
                <option value="">{modeleId ? "Choisir la réparation…" : "Choisissez d'abord le modèle"}</option>
                {reparations.map(([id, nom]) => <option key={id} value={id}>{nom}</option>)}
              </select>
              {erreurs.reparation && <p className="field-error">{erreurs.reparation}</p>}
            </div>
          </div>
          {options.length > 1 && (
            <div className="mt-4 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Qualité de la pièce">
              {options.map((o) => (
                <label key={o.qualite} className={`flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-2 text-sm ${choisi === o ? "border-ink bg-surface ring-1 ring-ink" : "border-line hover:border-ink"}`}>
                  <span className="flex items-center gap-2">
                    <input type="radio" name="qualite" checked={choisi === o} onChange={() => setQualite(o.qualite)} className="accent-brand" />
                    {o.qualite}
                    {o.enStock && <span className="rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">en stock</span>}
                  </span>
                  <span className="font-semibold">{prixCourt(o.prix)}</span>
                </label>
              ))}
            </div>
          )}
          {choisi?.enStock !== undefined && (
            <p className={`mt-4 text-sm font-semibold ${choisi.enStock ? "text-success" : "text-brand-strong"}`}>
              {choisi.enStock ? "Pièce en stock : réparable le jour même." : `Pièce sur commande : premiers créneaux à partir du ${limite ? new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${limite.date}T12:00:00Z`)) : "jour de son arrivée"}, le temps qu'elle arrive.`}
            </p>
          )}
        </Etape>

        <Etape n={2} titre="Le jour et l'heure">
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2 pt-1" role="radiogroup" aria-label="Jour">
            {creneaux.map((j) => {
              const libres = j.creneaux.filter((c) => c.libre).length;
              return (
                <button key={j.date} type="button" role="radio" aria-checked={date === j.date} disabled={!libres} onClick={() => (setDate(j.date), setHeure(""))}
                  className={`min-h-14 shrink-0 rounded-2xl border px-4 py-2 text-left text-sm first-letter:uppercase disabled:opacity-40 ${date === j.date ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>
                  <span className="block font-semibold first-letter:uppercase">{j.libelle}</span>
                  <span className={`text-xs ${date === j.date ? "text-white/70" : "text-muted"}`}>{libres ? `${libres} créneau${libres > 1 ? "x" : ""}` : "Complet"}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6" role="radiogroup" aria-label="Heure">
            {jour?.creneaux.map((c) => (
              <button key={c.heure} type="button" role="radio" aria-checked={heure === c.heure} disabled={!c.libre} title={c.libre ? undefined : "Déjà pris"} onClick={() => setHeure(c.heure)}
                className={`min-h-11 rounded-xl border text-sm font-semibold disabled:cursor-not-allowed disabled:border-line disabled:bg-surface disabled:text-subtle disabled:line-through ${heure === c.heure ? "border-brand bg-brand text-white" : "border-line bg-white hover:border-ink"}`}>
                {c.heure.replace(":", "h")}{!c.libre && <span className="sr-only"> : déjà pris</span>}
              </button>
            ))}
          </div>
          {!creneaux.length && <p className="text-sm text-muted">Aucun créneau en ligne pour le moment : appelez-nous.</p>}
          {erreurs.heure && <p className="field-error mt-2">{erreurs.heure}</p>}
        </Etape>

        <Etape n={3} titre="Vos coordonnées">
          <div className="grid gap-4 sm:grid-cols-2">
            {champ("prenom", "Prénom", "text", "given-name")}
            {champ("nom", "Nom", "text", "family-name")}
            {champ("email", "E-mail", "email", "email")}
            {champ("telephone", "Téléphone", "tel", "tel")}
          </div>
          <div className="mt-4">
            <label htmlFor="rdv-note" className="field-label">La panne en quelques mots <span className="font-normal text-muted">(facultatif)</span></label>
            <textarea id="rdv-note" name="note" rows={3} className="field" placeholder="Ex. : écran fissuré après une chute, le tactile marche encore." />
          </div>
        </Etape>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24" aria-label="Récapitulatif">
        <div className="overflow-hidden rounded-3xl bg-ink text-white shadow-pop">
          <div className="p-6">
            <p className="text-sm text-white/60">Votre rendez-vous</p>
            <p className="mt-1 font-display text-lg font-semibold">{choisi ? `${choisi.reparation} · ${choisi.modele}` : "Choisissez votre réparation"}</p>
            {choisi?.qualite && <p className="text-white/80">{choisi.qualite}</p>}
            <p className="mt-1 text-white/80 first-letter:uppercase">{heure && jour ? `${jour.libelle.replace(/^(Aujourd'hui|Demain), /, "")} à ${heure.replace(":", "h")}` : "Jour et heure à choisir"}</p>
            <p className="mt-5 text-sm text-white/60">Prix TTC pièce + main-d&apos;œuvre</p>
            <p className="font-display text-5xl font-bold tracking-tight">
              {choisi ? prixCourt(prixFinal) : "— €"}
              {remise > 0 && <span className="ml-2 align-middle text-lg font-medium text-white/60 line-through">{prixCourt(choisi!.prix)}</span>}
            </p>
            {choisi && (
              <div className="mt-4">
                <label htmlFor="rdv-code" className="text-sm text-white/60">Code promo</label>
                <div className="mt-1 flex gap-2">
                  <input id="rdv-code" value={codeSaisi} onChange={(e) => setCodeSaisi(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); appliquerCode(); } }}
                    className="min-h-11 w-full min-w-0 rounded-xl border border-white/20 bg-white/10 px-3 text-sm uppercase text-white placeholder:text-white/40 focus:border-cyan focus:outline-none" placeholder="Votre code" autoComplete="off" />
                  <button type="button" onClick={appliquerCode} className="min-h-11 shrink-0 rounded-xl bg-white/15 px-4 text-sm font-semibold hover:bg-white/25">Appliquer</button>
                </div>
                {promoMsg && <p className="mt-1.5 text-sm text-white/80" role="status">{promoMsg}</p>}
              </div>
            )}
            {choisi && sansPaiement && (
              <p className="mt-5 rounded-2xl border border-white/15 p-3 text-sm"><strong>À régler à la boutique</strong><span className="block text-white/70">Paiement en ligne : bientôt disponible.</span></p>
            )}
            {choisi && !sansPaiement && (
              <div className="mt-5 space-y-2" role="radiogroup" aria-label="Paiement">
                {acompteUtile && (
                  <label className={`flex cursor-pointer gap-3 rounded-2xl border p-3 text-sm ${mode === "acompte" ? "border-cyan bg-white/10" : "border-white/15"}`}>
                    <input type="radio" name="mode" checked={mode === "acompte"} onChange={() => setMode("acompte")} className="mt-0.5 accent-cyan" />
                    <span><strong>Acompte de {prixCourt(acompteFinal)}</strong> maintenant<span className="block text-white/70">et {prixCourt(Math.round((prixFinal - acompteFinal) * 100) / 100)} à la boutique</span></span>
                  </label>
                )}
                <label className={`flex cursor-pointer gap-3 rounded-2xl border p-3 text-sm ${mode === "total" || !acompteUtile ? "border-cyan bg-white/10" : "border-white/15"}`}>
                  <input type="radio" name="mode" checked={mode === "total" || !acompteUtile} onChange={() => setMode("total")} className="mt-0.5 accent-cyan" />
                  <span><strong>Tout payer en ligne : {prixCourt(prixFinal)}</strong><span className="block text-white/70">rien à régler sur place</span></span>
                </label>
              </div>
            )}
          </div>
          <div className="space-y-3 bg-white/5 p-4">
            <label className="flex gap-2 text-xs text-white/80">
              <input type="checkbox" name="cgv" className="mt-0.5 accent-cyan" aria-invalid={Boolean(erreurs.cgv)} />
              <span>J&apos;accepte les <Link href="/conditions-reparation" target="_blank" className="underline">conditions de réparation</Link>.</span>
            </label>
            {erreurs.cgv && <p className="text-xs font-semibold text-cyan">{erreurs.cgv}</p>}
            <p ref={resume} tabIndex={-1} role="alert" className={erreur ? "rounded-xl bg-white/10 p-3 text-sm font-medium" : "sr-only"}>{erreur}</p>
            <button className="btn-accent w-full" disabled={envoi}>
              {envoi ? <Loader2 className="size-5 animate-spin" aria-hidden /> : sansPaiement ? <CalendarCheck className="size-5" aria-hidden /> : <Lock className="size-5" aria-hidden />}
              {sansPaiement ? "Réserver mon créneau" : choisi ? `Réserver et payer ${prixCourt(acompteUtile && mode === "acompte" ? acompteFinal : prixFinal)}` : "Réserver"}
            </button>
            <p className="text-center text-xs text-white/55">{sansPaiement ? "Aucun paiement maintenant." : "Paiement sécurisé."} Un empêchement ? Appelez-nous pour déplacer le rendez-vous.</p>
          </div>
        </div>
      </aside>
    </form>
  );
}
