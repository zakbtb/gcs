/** Promos du moment, partagées entre l'accueil et la page réparation. Prix TTC. */
/** Une promo de la bande d'accueil. `barre` = prix réellement pratiqué avant la promo. */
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

/** Promos du moment. Prix TTC, cohérents avec data/tarifs-reparation.json. Pas de promo « pour remplir » : une promo retirée, c'est une ligne supprimée ici. */
export const PROMOS: Promo[] = [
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
    id: "vitre-arriere",
    surtitre: "Réparation",
    titre: "Vitre arrière iPhone",
    prix: "dès 59 €",
    note: "Prix TTC selon le modèle, vitre sans logo, posée. Garantie 6 mois.",
    image: "/promos/vitre-arriere.jpg",
    alt: "Téléphone vu de dos avec une vitre arrière neuve",
    href: "/reparation-telephone-montpellier#simulateur",
    action: "Voir le prix pour mon modèle",
  },
];


/** Retirée du site le 28/12/2026 (direction, « pour le moment ») : remettre dans PROMOS pour la réafficher. */
export const PROMO_SS06_EN_PAUSE: Promo = {
    id: "snap-ss06",
    surtitre: "Nouveau",
    titre: "Snapchat bloqué, erreur SS06",
    prix: "35 €",
    note: "Prix TTC. Vous ne payez que si Snapchat se rouvre.",
    image: "/promos/diagnostic.jpg",
    alt: "Téléphone posé sur un socle",
    href: "/reparation-telephone-montpellier#rendez-vous",
    action: "Prendre rendez-vous",
  };
