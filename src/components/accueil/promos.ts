/** Promos du moment, partagées entre l'accueil et la page réparation. Prix TTC. */
/** Une affiche du carrousel. `barre` = prix réellement pratiqué avant la promo. */
type Promo = {
  id: string;
  surtitre: string;
  titre: string;
  prix: string;
  barre?: string;
  note: string;
  image: string;
  alt: string;
  href: string;
  action: string;
};

/** Promos du moment, reprises des affiches de la boutique. Prix TTC. */
export const PROMOS: Promo[] = [
  {
    id: "snap-ss06",
    surtitre: "Nouveau",
    titre: "Snapchat bloqué, erreur SS06",
    prix: "35 €",
    note: "Prix TTC. Vous ne payez que si Snapchat se rouvre.",
    image: "/promos/diagnostic.jpg",
    alt: "Téléphone posé sur un socle",
    href: "/reparation-telephone-montpellier#rendez-vous",
    action: "Prendre rendez-vous",
  },
  {
    id: "verre-trempe",
    surtitre: "Protection",
    titre: "Verre trempé",
    prix: "Offert",
    note: "Avec toute réparation.",
    image: "/promos/verre-trempe.jpg",
    alt: "Verre trempé posé au-dessus d'un téléphone",
    href: "/reparation-telephone-montpellier#simulateur",
    action: "Voir le prix de ma réparation",
  },
  {
    id: "batterie",
    surtitre: "Réparation",
    titre: "Batterie toutes marques",
    prix: "35 €",
    note: "Prix TTC, batterie posée. Garantie 6 mois.",
    image: "/promos/batterie.jpg",
    alt: "Téléphone ouvert avec une batterie neuve à côté",
    href: "/reparation-telephone-montpellier#rendez-vous",
    action: "Prendre rendez-vous",
  },
  {
    id: "vitre-arriere",
    surtitre: "Réparation",
    titre: "Vitre arrière iPhone",
    prix: "59 €",
    note: "Prix TTC, vitre sans logo, posée. Garantie 6 mois.",
    image: "/promos/vitre-arriere.jpg",
    alt: "Téléphone vu de dos avec une vitre arrière neuve",
    href: "/reparation-telephone-montpellier#rendez-vous",
    action: "Prendre rendez-vous",
  },
  {
    id: "pack-protection",
    surtitre: "Protection",
    titre: "Pack coque + film hydrogel",
    prix: "20 €",
    barre: "25 €",
    note: "Prix TTC, une coque et un film hydrogel transparent.",
    image: "/promos/pack-protection.jpg",
    alt: "Une coque noire et un téléphone avec son film de protection",
    href: "/boutique",
    action: "Voir la boutique",
  },
  {
    id: "diagnostic",
    surtitre: "Atelier",
    titre: "Diagnostic",
    prix: "Gratuit",
    note: "On vous annonce le prix avant de réparer.",
    image: "/promos/diagnostic.jpg",
    alt: "Téléphone posé sur un socle",
    href: "/reparation-telephone-montpellier#rendez-vous",
    action: "Prendre rendez-vous",
  },
];

