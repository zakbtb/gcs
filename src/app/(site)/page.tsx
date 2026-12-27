import Link from "next/link";
import { DernieresReservations } from "@/components/accueil/DernieresReservations";
import {
  ArrowRight, BadgeCheck, Clock, ShieldCheck, Smartphone, Star, Check, MapPin, Battery, Droplets, Unlock, Database,
  Home as HomeIcon, Stethoscope, Gamepad2, Laptop, RefreshCcw, Code2,
} from "lucide-react";
import { BandePromos } from "@/components/accueil/BandePromos";
import { Apparition } from "@/components/ui/Apparition";
import { Simulateur } from "@/components/reparation/Simulateur";
import { CarteProduit } from "@/components/boutique/CarteProduit";
import { IconeService } from "@/components/services/IconeService";
import { Accordeon } from "@/components/ui/Accordeon";
import { JsonLd } from "@/components/ui/JsonLd";
import { StatutOuverture } from "@/components/ui/StatutOuverture";
import { Val } from "@/components/ui/Val";
import { boutique, entreprise, prixVitrine, servicesProximite, type ServiceProximite } from "@/config/entreprise";
import { getTarifs } from "@/lib/tarifs";
import { getPiecesEnStock } from "@/lib/stock-magasin";
import { reservationPayanteOuverte } from "@/lib/stripe";
import { getCatalogue } from "@/lib/produits";
import { AccessoiresEnBoutique } from "@/components/boutique/AccessoiresEnBoutique";
import { faqJsonLd, meta } from "@/lib/seo";
import { prixCourt } from "@/lib/format";
import { horairesSemaine, plagesTexte } from "@/lib/horaires";

export const dynamic = "force-dynamic";

export const metadata = meta({
  titre: "Réparation de téléphone et téléphones d'occasion",
  description:
    "GCS à Montpellier : réparation de smartphones, consoles et PC dès 30 min, diagnostic gratuit, accessoires, téléphones d'occasion et services du quotidien.",
  chemin: "/",
});

const faq = [
  { q: "Combien de temps dure la réparation d'un iPhone ?", r: "La plupart des réparations (écran, batterie, connecteur) sont réalisées en 20 à 45 minutes, pendant que vous patientez ou faites une course. Les interventions plus longues (désoxydation, consoles, PC) demandent 24 à 48 h." },
  { q: "Le diagnostic est-il vraiment gratuit ?", r: "Oui. Nous examinons votre appareil gratuitement et sans engagement, puis nous vous annonçons un prix ferme avant toute intervention." },
  { q: "Vos téléphones reconditionnés sont-ils garantis ?", r: `Oui : chaque téléphone est testé et garanti ${boutique.garantieReconditionneMois} mois par GCS, en plus de la garantie légale de conformité.` },
  { q: "Pouvez-vous faire ma carte grise ?", r: "Oui, en boutique : changement de titulaire, changement d'adresse, duplicata, déclaration de cession… Passez avec vos documents, on vous dit tout de suite ce qu'il faut et combien ça coûte." },
  { q: "Mes données sont-elles en sécurité pendant la réparation ?", r: "Nous n'accédons à vos données que si c'est indispensable et avec votre accord. Nous vous conseillons toutefois de faire une sauvegarde avant toute réparation ; nous pouvons aussi la réaliser pour vous." },
];

const servicesRep = [
  { icon: Smartphone, nom: "Écran" },
  { icon: Battery, nom: "Batterie" },
  { icon: Gamepad2, nom: "Consoles" },
  { icon: Laptop, nom: "PC & tablettes" },
  { icon: Droplets, nom: "Désoxydation" },
  { icon: Unlock, nom: "Déblocage opérateur" },
  { icon: Database, nom: "Transfert de données" },
  { icon: HomeIcon, nom: "Réparation à domicile" },
];

/** La promo mise en avant dans le hero (une seule). Les autres sont dans la bande sous le hero. */
const PROMO_HERO = { titre: "Verre trempé offert", prix: "avec toute réparation", href: "/reparation-telephone-montpellier#simulateur" };

/** Les 12 services de proximité regroupés en 4 familles lisibles. « Nouveau » sur une seule. */
const grouper = (ids: string[]) => ids.map((id) => servicesProximite.find((s) => s.id === id)).filter(Boolean) as ServiceProximite[];
const familles: { titre: string; nouveau?: boolean; services: ServiceProximite[] }[] = [
  { titre: "Carte grise", nouveau: true, services: grouper(["carte-grise", "aide-administrative"]) },
  { titre: "Recharge & SIM", services: grouper(["recharge-mobile", "transfert-credit", "cartes-sim"]) },
  { titre: "Voyages", services: grouper(["billets-avion", "hotels", "location-voiture", "bus-train"]) },
  { titre: "Colis & cartes", services: grouper(["point-relais", "cartes-pcs"]) },
];

export default async function Accueil() {
  const [tarifs, catalogue] = await Promise.all([getTarifs(), getCatalogue()]);
  const vedettes = catalogue.produits.filter((p) => p.actif && p.misEnAvant && !p.appareil).slice(0, 4);
  const nomCat = Object.fromEntries(catalogue.categories.map((c) => [c.id, c.nom]));

  return (
    <>
      <JsonLd data={faqJsonLd(faq.map((f) => ({ q: f.q, r: f.r })))} />

      {/* ============ HERO : le message et le prix, tout de suite ============ */}
      <section className="relative overflow-hidden bg-brand text-white" aria-labelledby="titre-hero">
        <div className="absolute -left-32 top-10 size-[34rem] rounded-full bg-brand-strong/70 blur-[110px]" aria-hidden />
        <div className="absolute -right-24 -top-24 size-[26rem] rounded-full bg-accent/15 blur-[120px]" aria-hidden />
        <Apparition className="container-x relative grid grid-cols-1 gap-12 pb-20 pt-12 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16 lg:pb-28 lg:pt-20">
          <div className="min-w-0">
            <Link href={PROMO_HERO.href} data-cascade className="group inline-flex max-w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-full bg-ink/35 py-1.5 pl-1.5 pr-4 text-sm backdrop-blur-sm transition-colors duration-200 hover:bg-ink/50">
              <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-extrabold uppercase tracking-wide text-ink">Promo</span>
              <span className="font-medium"><span className="font-extrabold text-accent">{PROMO_HERO.titre}</span> {PROMO_HERO.prix}</span>
              <ArrowRight className="size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <h1 id="titre-hero" data-cascade className="titre-hero mt-7 text-[2.9rem] sm:text-6xl lg:text-[4.9rem]">
              Votre téléphone réparé.
              <br />
              <span className="text-accent">Et tout pour le garder.</span>
            </h1>
            <p data-cascade className="mt-7 max-w-[34rem] text-lg leading-relaxed text-white/85 sm:text-xl">
              Smartphones, consoles et PC réparés à Montpellier, souvent en 30 minutes. Le prix est annoncé avant d&apos;ouvrir votre appareil, et c&apos;est garanti {boutique.garantieReparationMois} mois.
            </p>
            <ul data-cascade className="mt-8 flex flex-wrap gap-x-7 gap-y-3 text-[0.95rem] font-medium text-white">
              {[
                { i: Stethoscope, t: "Diagnostic gratuit" },
                { i: Clock, t: "Réparation dès 30 min" },
                { i: ShieldCheck, t: `Garantie ${boutique.garantieReparationMois} mois` },
              ].map(({ i: I, t }) => (
                <li key={t} className="flex items-center gap-2"><I className="size-[1.1rem] text-accent" aria-hidden /> {t}</li>
              ))}
            </ul>
            <div data-cascade className="mt-8 flex flex-wrap gap-3">
              <Link href="/rendez-vous" className="btn-accent">Prendre rendez-vous</Link>
              <Link href="#simulateur" className="btn-ghost-dark">Voir le prix</Link>
            </div>
            <a data-cascade href={entreprise.googleAvis} target="_blank" rel="noopener noreferrer" className="mt-7 inline-flex items-center gap-2.5 rounded-full bg-white px-4 py-2 text-sm text-ink shadow-pop transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.98]">
              <Star className="size-4 fill-brand text-brand" aria-hidden />
              <span className="font-extrabold">{entreprise.googleNote.toLocaleString("fr-FR")}/5</span>
              <span className="text-muted">· {entreprise.googleNbAvis} avis Google</span>
            </a>
          </div>
          <div data-cascade id="simulateur" className="min-w-0">
            <Simulateur tarifs={tarifs} compact garantieMois={boutique.garantieReparationMois} piecesEnStock={await getPiecesEnStock(tarifs)} reservationEnLigne={reservationPayanteOuverte()} />
            <p className="mt-3 text-center text-sm text-white/70 lg:text-left">Autre marque ou autre panne ? <Link href="/reparation-telephone-montpellier#simulateur" className="font-semibold text-white underline underline-offset-4">Tous les tarifs</Link> · <Link href="/rendez-vous" className="font-semibold text-accent underline underline-offset-4">Prendre rendez-vous</Link></p>
          </div>
        </Apparition>
      </section>

      {/* ============ PROMOS : une bande qui glisse, après le message ============ */}
      <DernieresReservations />
      <BandePromos />

      {/* ============ ACCÈS RAPIDE : quatre portes, sans boîtes ============ */}
      <section className="bg-white pb-10 pt-14 sm:pb-14 sm:pt-20" aria-labelledby="titre-acces">
        <Apparition className="container-x">
          <h2 id="titre-acces" className="text-sm font-semibold uppercase tracking-[0.14em] text-muted">Que cherchez-vous ?</h2>
          <ul className="mt-4 grid border-t border-line sm:grid-cols-2 lg:grid-cols-4">
            {[
              { t: "Réparer mon téléphone", d: "Choisissez votre créneau en ligne, diagnostic gratuit.", href: "/rendez-vous" },
              { t: "Protéger mon écran", d: "Film hydrogel découpé sur mesure, posé en boutique.", href: "/boutique/protection-hydrogel" },
              { t: "Acheter un téléphone", d: `iPhone reconditionnés, garantis ${boutique.garantieReconditionneMois} mois.`, href: "/telephones-reconditionnes" },
              { t: "Faire une démarche", d: "Carte grise, recharge, billets, colis.", href: "/services" },
            ].map(({ t, d, href }) => (
              <li key={href} data-cascade className="min-w-0 border-b border-line sm:odd:border-r lg:border-b-0 lg:border-r lg:last:border-r-0">
                <Link href={href} className="group flex h-full flex-col gap-2 px-4 py-6 transition-colors duration-200 sm:px-6 lg:py-8 hover:bg-surface">
                  <span className="font-display text-2xl font-extrabold leading-tight text-balance text-ink lg:text-[1.45rem] xl:text-[1.7rem]">{t}</span>
                  <span className="text-muted">{d}</span>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-3 font-semibold text-brand">Voir <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-1" aria-hidden /></span>
                </Link>
              </li>
            ))}
          </ul>
        </Apparition>
      </section>

      {/* ============ RÉPARATION : ce qu'on répare, et la preuve en photo quand elle existe ============ */}
      <section className="relative overflow-hidden bg-ink py-20 text-white sm:py-28" aria-labelledby="titre-rep">
        <div className="absolute right-0 top-0 size-[36rem] translate-x-1/3 -translate-y-1/3 rounded-full bg-brand/30 blur-[120px]" aria-hidden />
        <Apparition className="container-x relative grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-20">
          <div>
            <h2 id="titre-rep" data-cascade className="font-display text-4xl font-extrabold leading-[1.02] sm:text-5xl">
              Écran cassé ? Batterie à plat ?
              <br />
              <span className="text-accent">On s&apos;en occupe aujourd&apos;hui.</span>
            </h2>
            <p data-cascade className="mt-6 max-w-xl text-lg text-white/75">Pièces de qualité, diagnostic gratuit, prix annoncé avant de toucher à votre appareil. Avec ou sans rendez-vous.</p>
            <ul data-cascade className="mt-8 grid grid-cols-2 gap-x-8 gap-y-3 text-[1.05rem] font-medium">
              {servicesRep.map(({ icon: I, nom }) => (
                <li key={nom} className="flex items-center gap-3 border-b border-white/10 pb-3">
                  <I className="size-5 shrink-0 text-accent" aria-hidden /> {nom}
                </li>
              ))}
            </ul>
            <div data-cascade className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/reparation-telephone-montpellier#simulateur" className="btn-accent">Voir le prix de ma réparation <ArrowRight className="size-5" aria-hidden /></Link>
              <Link href="/reparation-telephone-montpellier" className="btn-ghost-dark">Tout sur la réparation</Link>
            </div>
          </div>
          {entreprise.photosBoutique.avantApres ? (
            <figure data-cascade className="relative overflow-hidden rounded-[2rem] shadow-pop">
              <img src={entreprise.photosBoutique.avantApres} alt="Un écran cassé, puis le même téléphone réparé chez GCS" width={1200} height={1500} className="aspect-[4/5] w-full object-cover" loading="lazy" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent p-6 text-sm font-medium">Avant / après, même angle, même lumière. Réparé au comptoir du 5 rue des Catalpas.</figcaption>
            </figure>
          ) : (
            <div data-cascade className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-8 sm:p-10">
              <p className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-accent">Comment ça se passe</p>
              <ol className="mt-6 space-y-6">
                {[
                  { t: "Vous passez, ou vous réservez.", d: "Avec ou sans rendez-vous, du lundi au samedi." },
                  { t: "On regarde, on vous dit le prix.", d: "Diagnostic gratuit. Rien n'est ouvert sans votre accord." },
                  { t: "Vous repartez avec.", d: "Écran et batterie : le temps d'un café. Le reste : 24 à 48 h." },
                ].map((e) => (
                  <li key={e.t} className="flex gap-4">
                    <Check className="mt-1 size-5 shrink-0 text-accent" aria-hidden />
                    <span><span className="block font-display text-xl font-bold">{e.t}</span><span className="text-white/70">{e.d}</span></span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </Apparition>
      </section>

      {/* ============ ENGAGEMENTS : trois phrases, pas trois cartes ============ */}
      <section className="bg-brand py-20 text-white sm:py-28" aria-labelledby="titre-engagements">
        <Apparition className="container-x">
          <h2 id="titre-engagements" data-cascade className="max-w-3xl font-display text-4xl font-extrabold leading-[1.02] sm:text-5xl lg:text-6xl">
            Des engagements simples, <span className="text-accent">tenus à chaque fois.</span>
          </h2>
          <dl className="mt-14 divide-y divide-white/15 border-y border-white/15">
            {[
              { t: "Le prix avant la réparation.", d: "Diagnostic gratuit, devis clair, zéro frais caché. Vous décidez en connaissance de cause." },
              { t: "Rapide, sans rogner sur la qualité.", d: "Pièces sélectionnées et testées. Les réparations courantes sont prêtes en moins d'une heure." },
              { t: `Garanti ${boutique.garantieReparationMois} mois. Écrit sur la facture.`, d: `Téléphones reconditionnés garantis ${boutique.garantieReconditionneMois} mois. Une équipe que vous connaissez, joignable en boutique ou sur Snapchat.` },
            ].map((e) => (
              <div key={e.t} data-cascade className="grid gap-3 py-8 md:grid-cols-[1.1fr_1fr] md:gap-12 md:py-10">
                <dt className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">{e.t}</dt>
                <dd className="text-lg text-white/80">{e.d}</dd>
              </div>
            ))}
          </dl>
        </Apparition>
      </section>

      {/* ============ LA BOUTIQUE EN PHOTOS (dès que les photos sont là) ============ */}
      {(entreprise.photosBoutique.facade || entreprise.photosBoutique.comptoir) && (
        <section className="bg-white py-20 sm:py-24" aria-labelledby="titre-boutique-photos">
          <Apparition className="container-x">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <h2 id="titre-boutique-photos" data-cascade className="font-display text-4xl font-extrabold leading-[1.02] sm:text-5xl">La boutique, <span className="text-brand">rue des Catalpas.</span></h2>
              <p data-cascade className="flex items-center gap-2 text-muted"><MapPin className="size-5 text-brand" aria-hidden /> <Val v={entreprise.adresse.rue} />, {entreprise.adresse.codePostal} {entreprise.adresse.ville}</p>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-[1.4fr_1fr]">
              {entreprise.photosBoutique.facade && <img data-cascade src={entreprise.photosBoutique.facade} alt="La façade de la boutique GCS à Montpellier" width={1600} height={1100} className="aspect-[16/11] w-full rounded-[2rem] object-cover shadow-card" loading="lazy" />}
              {entreprise.photosBoutique.comptoir && <img data-cascade src={entreprise.photosBoutique.comptoir} alt="Le comptoir de réparation GCS" width={1200} height={1200} className="aspect-square w-full rounded-[2rem] object-cover shadow-card md:aspect-auto md:h-full" loading="lazy" />}
            </div>
          </Apparition>
        </section>
      )}

      {/* ============ BOUTIQUE ============ */}
      {vedettes.length === 0 && (
        <section className="py-20 sm:py-24">
          <div className="container-x">
            <AccessoiresEnBoutique />
          </div>
        </section>
      )}
      {vedettes.length > 0 && (
        <section className="py-20 sm:py-24" aria-labelledby="titre-boutique">
          <Apparition className="container-x">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div data-cascade className="max-w-2xl">
                <h2 id="titre-boutique" className="font-display text-4xl font-extrabold leading-[1.02] sm:text-5xl">Coques, protections, chargeurs. <span className="text-brand">Tout pour votre téléphone.</span></h2>
                <p className="mt-4 text-lg text-muted">Commandez en ligne, faites-vous livrer ou retirez gratuitement en boutique.{boutique.livraison.gratuiteDes ? ` Livraison offerte dès ${prixCourt(boutique.livraison.gratuiteDes)}.` : ""}</p>
              </div>
              <Link data-cascade href="/boutique" className="btn-ghost shrink-0">Voir toute la boutique <ArrowRight className="size-4" aria-hidden /></Link>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {vedettes.map((p) => <div key={p.id} data-cascade><CarteProduit produit={p} nomCategorie={nomCat[p.categorie]} /></div>)}
            </div>
          </Apparition>
        </section>
      )}

      {/* ============ TÉLÉPHONES RECONDITIONNÉS ============ */}
      <section className="pb-20 sm:pb-24" aria-labelledby="titre-reco">
        <Apparition className="container-x">
          <div className="grid gap-8 overflow-hidden rounded-[2rem] bg-ink p-8 text-white sm:p-12 lg:grid-cols-[1.3fr_1fr] lg:items-center">
            <div data-cascade>
              <h2 id="titre-reco" className="font-display text-3xl font-extrabold leading-[1.05] sm:text-4xl">
                Smartphones reconditionnés{prixVitrine.reconditionnesDes != null && <><br /><span className="text-accent">dès {prixCourt(prixVitrine.reconditionnesDes)}</span></>}
              </h2>
              <p className="mt-4 max-w-xl text-white/75">Testés et garantis {boutique.garantieReconditionneMois} mois, avec {boutique.avantagesAppareil.join(" et ").toLowerCase()} {boutique.avantagesAppareil.length > 1 ? "offerts" : "offert"}. On rachète aussi votre ancien téléphone, payé tout de suite.</p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link href="/telephones-reconditionnes" className="btn-accent">Voir les téléphones <ArrowRight className="size-5" aria-hidden /></Link>
                <Link href="/services#estimation" className="btn-ghost-dark">Faire estimer mon téléphone</Link>
              </div>
            </div>
            <ul data-cascade className="grid gap-5 text-sm">
              {[
                { i: RefreshCcw, t: "Rachat de votre ancien téléphone", d: "Estimation gratuite, paiement immédiat" },
                { i: ShieldCheck, t: `Garantie ${boutique.garantieReconditionneMois} mois`, d: "En plus de la garantie légale de conformité" },
                ...(prixVitrine.simPrepayee != null ? [{ i: Smartphone, t: `Cartes SIM prépayées dès ${prixCourt(prixVitrine.simPrepayee)}`, d: "Orange, Free, SFR, jusqu'à 200 Go" }] : []),
              ].map(({ i: I, t, d }) => (
                <li key={t} className="flex gap-3 border-l-0 border-white/10">
                  <I className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
                  <span><span className="block text-base font-semibold">{t}</span><span className="text-white/65">{d}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </Apparition>
      </section>

      {/* ============ DÉMARCHES : quatre familles, pas douze tuiles ============ */}
      <section className="bg-white py-20 sm:py-24" aria-labelledby="titre-autres">
        <Apparition className="container-x">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <h2 id="titre-autres" data-cascade className="max-w-2xl font-display text-4xl font-extrabold leading-[1.02] sm:text-5xl">Vos démarches du quotidien, <span className="text-brand">au même endroit.</span></h2>
            <Link data-cascade href="/services" className="btn-ghost shrink-0">Tous les services <ArrowRight className="size-4" aria-hidden /></Link>
          </div>
          <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {familles.map((f) => (
              <div key={f.titre} data-cascade>
                <h3 className="flex items-center gap-3 font-display text-xl font-extrabold">
                  {f.titre}
                  {f.nouveau && <span className="rounded-full bg-ink px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-accent">Nouveau</span>}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {f.services.map((sv) => (
                    <li key={sv.id}>
                      <Link href={`/services#${sv.id}`} className="group flex items-center gap-3 text-ink/85 transition-colors duration-150 hover:text-brand">
                        <IconeService icone={sv.icone} className="size-5 shrink-0 text-brand" />
                        <span className="font-medium">{sv.nom}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Apparition>
      </section>

      {/* ============ FAQ ============ */}
      <section className="bg-white py-20 sm:py-24" aria-labelledby="titre-faq">
        <div className="container-x grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div className="max-w-2xl">
            <h2 id="titre-faq" className="font-display text-4xl font-extrabold leading-[1.02] sm:text-5xl">Vous vous posez <span className="text-brand">une question ?</span></h2>
            <p className="mt-4 text-lg text-muted">Pas de réponse ici ? <Link href="/contact" className="font-semibold text-brand underline underline-offset-2">Contactez-nous</Link> ou écrivez-nous sur Snapchat ({entreprise.snapchat}).</p>
          </div>
          <Accordeon items={faq} />
        </div>
      </section>

      {/* ============ SITES WEB (discret) ============ */}
      <section className="pb-4">
        <div className="container-x">
          <Link href="/creation-site-web-montpellier" className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 transition-colors hover:border-ink sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><Code2 className="size-5" aria-hidden /></span>
              <span><span className="block font-semibold">Vous êtes un professionnel ?</span><span className="text-sm text-muted">On crée aussi des sites web pour les commerces et artisans de Montpellier.</span></span>
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-brand">En savoir plus <ArrowRight className="size-4" aria-hidden /></span>
          </Link>
        </div>
      </section>

      {/* ============ CTA FINAL ============ */}
      <section className="py-16 sm:py-20">
        <div className="container-x">
          <div className="relative grid gap-10 overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand to-brand-strong p-8 text-white sm:p-12 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div className="bg-grid absolute inset-0 opacity-60 [mask-image:linear-gradient(to_left,black,transparent)]" aria-hidden />
            <div className="relative">
              <h2 className="text-3xl font-semibold sm:text-4xl">Un téléphone en panne ? Passez nous voir.</h2>
              <p className="mt-3 max-w-xl text-lg text-white/85">Diagnostic gratuit, avec ou sans rendez-vous. Le prix vous est annoncé avant toute intervention.</p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link href="/reparation-telephone-montpellier#simulateur" className="btn bg-white text-ink hover:bg-accent">Voir le prix de ma réparation</Link>
                <a href={`tel:${entreprise.telephoneLien}`} className="btn-ghost-dark">Appeler la boutique</a>
              </div>
            </div>
            <div className="relative rounded-2xl bg-ink/30 p-6 backdrop-blur">
              <p className="flex items-center gap-2 font-semibold"><BadgeCheck className="size-5 text-cyan" aria-hidden /> Boutique GCS</p>
              <p className="mt-2 text-sm text-white/80"><Val v={entreprise.adresse.rue} />, {entreprise.adresse.codePostal} {entreprise.adresse.ville}</p>
              <StatutOuverture className="mt-3 text-sm" />
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                {horairesSemaine().map((h) => (
                  <div key={h.jour} className="contents">
                    <dt className="text-white/70">{h.nom}</dt>
                    <dd className="text-right">{plagesTexte(h.plages)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
