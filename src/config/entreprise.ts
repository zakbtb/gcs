/**
 * ============================================================================
 *  FICHIER DE CONFIGURATION UNIQUE DE L'ENTREPRISE
 * ============================================================================
 *  Toutes les informations de la société utilisées sur le site (en-tête,
 *  pied de page, pages légales, SEO, e-mails…) viennent de ce fichier.
 *
 *  ➜ Chaque valeur qui commence par "[À COMPLÉTER" doit être remplie.
 *    Astuce : cherchez « À COMPLÉTER » dans ce fichier (Ctrl+F).
 *    Tant qu'un champ n'est pas rempli, il s'affiche surligné en jaune sur
 *    le site pour que vous le repériez facilement.
 * ============================================================================
 */

export const A_COMPLETER = "[À COMPLÉTER";

export const entreprise = {
  /* ---------- Identité ---------- */
  nomCommercial: "GCS",
  nomComplet: "Global Connect Services",
  raisonSociale: "Pronet Services Plus",
  formeJuridique: "SASU",
  capitalSocial: "1 000 €",
  siret: "938 754 488 00014",
  rcs: "RCS Montpellier 938 754 488",
  tvaIntracom: "FR08 938754488",
  codeApe: "4742Z",
  directeurPublication: "Zakarya BOUTOUB, Président",

  /* ---------- Coordonnées ---------- */
  adresse: {
    rue: "5 rue des Catalpas",
    codePostal: "34070",
    ville: "Montpellier",
    pays: "France",
    // Coordonnées GPS de la boutique (pour Google et la carte). Laisser null si inconnu.
    latitude: 43.592316 as number | null, // Base Adresse Nationale (api-adresse.data.gouv.fr)
    longitude: 3.884157 as number | null,
  },
  telephone: "06 15 98 75 93",
  // Format international sans espace, utilisé pour les liens « Appeler »
  telephoneLien: "+33615987593",
  email: "contact@gcs34.fr",
  emailDonneesPersonnelles: "contact@gcs34.fr",

  /* ---------- Réseaux sociaux ---------- */
  snapchat: "gcs34070",
  instagram: "", // ex. "https://instagram.com/xxx" (laisser vide si aucun)
  facebook: "",
  googleAvis: "https://maps.google.com/?cid=10419461280825108457", // fiche Google de la boutique (avis)
  // Vraie note Google, à mettre à jour de temps en temps (relevée le 19/12/2026). Jamais d'étoiles décoratives sur le site.
  googleNote: 4.8,
  googleNbAvis: 52,

  /* ---------- Photos de la boutique (accueil) ----------
     Déposez les fichiers dans public/boutique/ puis renseignez les chemins ci-dessous.
     Tant qu'un champ est vide, la section correspondante s'adapte toute seule (pas de trou, pas d'image grise).
     Conseils charte : lumière du jour, même comptoir, visages et IMEI floutés. */
  photosBoutique: {
    facade: "", // ex. "/boutique/facade.jpg" — la devanture, 5 rue des Catalpas
    comptoir: "", // ex. "/boutique/comptoir.jpg" — vous au comptoir, téléphone ouvert
    avantApres: "", // ex. "/boutique/avant-apres.jpg" — écran cassé / écran remplacé, même angle
  },

  /* ---------- Site ---------- */
  // Adresse définitive du site (sans / final). Sert au SEO, au sitemap et aux e-mails.
  // L'adresse provisoire Hostinger (*.hostingersite.com) n'est jamais utilisée comme adresse officielle.
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL && !process.env.NEXT_PUBLIC_SITE_URL.includes("hostingersite.com")
      ? process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")
      : "https://gcs34.fr",

  /* ---------- Horaires ----------
   * jour : 0 = dimanche, 1 = lundi … 6 = samedi
   * plages au format "HH:MM"
   */
  horaires: [
    { jour: 1, nom: "Lundi", plages: [["10:00", "19:00"]] },
    { jour: 2, nom: "Mardi", plages: [["10:00", "19:00"]] },
    { jour: 3, nom: "Mercredi", plages: [["10:00", "19:00"]] },
    { jour: 4, nom: "Jeudi", plages: [["10:00", "19:00"]] },
    { jour: 5, nom: "Vendredi", plages: [["10:00", "13:00"], ["14:45", "19:00"]] },
    { jour: 6, nom: "Samedi", plages: [["10:00", "19:00"]] },
    { jour: 0, nom: "Dimanche", plages: [] },
  ] as { jour: number; nom: string; plages: [string, string][] }[],

  /* ---------- Hébergeur du site (obligatoire dans les mentions légales) ---------- */
  hebergeur: {
    nom: "Hostinger International Ltd",
    adresse: "61 Lordou Vironos Street, 6023 Larnaca, Chypre",
    telephone: "Formulaire de contact : hostinger.fr/contact",
    site: "https://www.hostinger.fr",
  },

  /* ---------- Médiateur de la consommation (obligatoire pour la vente aux particuliers) ---------- */
  mediateur: {
    // CM2C, référencé par la CECMC. Saisine en ligne : https://www.cm2c.net/declarer-un-litige.php
    nom: "CM2C (Centre de la médiation de la consommation de conciliateurs de justice)",
    adresse: "49 rue de Ponthieu, 75008 Paris",
    site: "https://www.cm2c.net",
  },

  /* ---------- Assurance (recommandé pour les prestations web) ---------- */
  // Facultatif : nom de l'assureur RC Pro et zone couverte. Vide = la phrase n'est pas affichée.
  assuranceRcPro: "",

  /* ---------- Services complémentaires ---------- */
  partenairePointRelais: "Mondial Relay",
  zoneDomicile: "Montpellier et communes limitrophes", // zone de réparation à domicile
};

/* ============================================================================
 *  BOUTIQUE : livraison, garanties, paiement
 * ========================================================================== */
export const boutique = {
  devise: "EUR",
  livraison: {
    nom: "Livraison à domicile (Colis Privé, suivi)",
    transporteur: "Colis Privé",
    // Page officielle où le client saisit son numéro de suivi (pas de lien direct par numéro publié par Colis Privé)
    suiviUrl: "https://www.colisprive.fr",
    delai: "Expédiée après confirmation, suivi envoyé par e-mail",
    prix: 4.9, // € TTC
    gratuiteDes: null as number | null, // € TTC : livraison offerte à partir de ce montant (null = pas d'offre, choix du 19/12/2026)
    zones: "France métropolitaine",
  },
  retrait: {
    nom: "Retrait gratuit en boutique à Montpellier",
    delai: "On vous prévient dès que c'est prêt",
    prix: 0,
  },
  expeditionSous: "quelques jours", // délai indicatif : aucun engagement chiffré tant qu'il n'est pas tenu à coup sûr
  heureLimite: "19 h",
  // Garantie commerciale sur les réparations (en mois). Indiquez la vôtre.
  garantieReparationMois: 6,
  // Garantie commerciale GCS sur les téléphones vendus (en mois), en plus de la garantie légale de conformité de 2 ans (choix du 24/12/2026).
  // 12 mois seulement sur les appareils que le fournisseur garantit 1 an : mettre "garantieMois": 12 sur la fiche du produit.
  garantieReconditionneMois: 6,
  // Avantages GCS offerts avec chaque téléphone, tablette ou montre (liste vide pour ne rien afficher)
  avantagesAppareil: ["Câble de charge"], // choix du 24/12/2026 (le mot « offert » est ajouté par le site)
  // Vente en ligne des téléphones, accessoires et hydrogels (panier payé par carte). Choix de la direction le 25/12/2026 :
  // tout se commande et se paie en ligne, WhatsApp sert seulement aux renseignements.
  // false = panier fermé avec les clés Stripe réelles (réservation WhatsApp) ; en mode test, le panier reste ouvert.
  venteProduitsEnLigne: true,
  // Paiement en ligne suspendu (direction, 27/12/2026, le temps de régler Stripe) : aucun paiement sur le site,
  // « Paiement en ligne : bientôt disponible » sur les produits, et rendez-vous réservés sans payer (réglés en boutique).
  // Passer à false pour tout remettre comme avant.
  paiementEnLigneSuspendu: true,
  // Pendant ce temps, les articles se RÉSERVENT (direction, 27/12/2026) : plusieurs clients peuvent réserver le même article ;
  // la direction envoie un lien de paiement chacun son tour, le premier qui paie l'a, les autres reçoivent un mail d'excuse.
  // Délai laissé à un client pour payer avant de passer au suivant (heures), affiché dans l'admin.
  delaiPaiementReservationHeures: 24,
  // Numéro WhatsApp (format international sans +) pour les réservations
  whatsapp: "33615987593",
  // Délai des produits commandés sur demande (commande passée avant heureLimite)
  delaiSurCommande: "sur commande",
  // Phrase complète affichée sur le site
  delaiTexte: "Commandé pour vous, on vous prévient dès réception",
  // Rendez-vous de réparation réservés et payés sur le site (calendrier dans /admin/rendez-vous)
  rendezVous: {
    // Créneaux gardés pour les clients sans rendez-vous (direction, 28/12/2026) : affichés « indisponibles » sur /rendez-vous,
    // comme tout créneau pris, sans rien dire de plus. Heures creuses PROPOSÉES par Claude, à changer ici (jour 1 = lundi … 6 = samedi).
    // Chaque créneau peut être libéré ou ajouté au cas par cas dans /admin/rendez-vous.
    // Pièce pas en stock au magasin (direction, 28/12/2026) : commandée le jour même avant heureLimite (jours de commande),
    // sinon le jour de commande suivant ; reçue le lendemain (pas de livraison le dimanche ni les jours fermés) ;
    // premier créneau proposé ce jour-là à partir de heureArrivee. Valeurs PROPOSÉES, à changer ici.
    // Jours fermés décidés par la direction (en plus de ceux réglés dans /admin/rendez-vous) : 1er janvier 2027 (décidé le 27/12/2026).
    joursFermes: ["2027-01-01"],
    pieceSurCommande: {
      heureLimite: "19:00",
      joursCommande: [1, 2, 3, 4, 5], // lundi à vendredi : une réservation du samedi ou du dimanche est commandée lundi, RDV mardi
      joursLivraison: [1, 2, 3, 4, 5, 6],
      heureArrivee: "14:00",
    },
    sansRdv: {
      dureeMinutes: 30,
      heures: {
        1: ["10:00", "14:00"],
        2: ["10:00", "14:00"],
        3: ["10:00", "14:00"],
        4: ["10:00", "14:00"],
        5: ["10:00", "15:00"],
        6: ["10:00", "14:00"],
      } as Record<number, string[]>,
    },
    // Temps bloqué dans le calendrier par réparation (minutes), iPhone. Ordre donné par la direction le 25/12/2026
    // (écran 20 < batterie = caméra < connecteur = haut-parleur = écouteur < boutons ; lentille et vitre 20), durées proposées par Claude.
    durees: {
      ecran: 20, "lentille-camera": 20, "vitre-arriere": 20, batterie: 30, "camera-arriere": 30, "camera-avant": 30,
      "connecteur-charge": 40, "haut-parleur": 40, "ecouteur-interne": 40, boutons: 50, desoxydation: 10,
    } as Record<string, number>,
    // Android (toutes les marques sauf Apple), direction le 25/12/2026 : vitre 10-15 min, batterie 15-20, écran 25-30,
    // connecteur et haut-parleur 20-25. Caméras, lentille, boutons : pas encore donnés (20 en attendant).
    dureesAndroid: {
      "vitre-arriere": 10, batterie: 20, ecran: 30, "connecteur-charge": 20, "haut-parleur": 20, "ecouteur-interne": 20,
      "camera-arriere": 20, "camera-avant": 20, "lentille-camera": 20, boutons: 20, desoxydation: 10,
    } as Record<string, number>,
    pasMinutes: 10, // heures de début proposées toutes les 10 minutes
    dureeDepotMinutes: 10, // réparations de plus de 3 h sans durée ci-dessus : on bloque seulement le temps du dépôt
    parCreneau: 1, // réparations en même temps (DÉCIDÉ 25/12/2026 : 1 pour l'instant)
    // Acompte en ligne : couvre la pièce sans montrer son prix d'achat = prix affiché moins le forfait de main-d'œuvre,
    // arrondi à la dizaine au-dessus (forfaits du 22/12/2026). DÉCIDÉ par la direction le 25/12/2026.
    acompte: {
      forfaits: { ecran: 40, batterie: 40, "camera-arriere": 40, "camera-avant": 50, "connecteur-charge": 50, "lentille-camera": 20, "vitre-arriere": 50 } as Record<string, number>,
      forfaitEcranDepuisIphone15: 50,
      arrondi: 10,
      pourcentageSinon: 50, // réparations sans forfait connu : moitié du prix, arrondie
    },
    // Code promo sur la main-d'œuvre des réparations réservées en ligne (DÉCIDÉ par la direction le 27/12/2026 : -20 %).
    // Remise = pourcentage du forfait ci-dessus, arrondie aux 5 € au-dessus (on n'affiche jamais la main-d'œuvre).
    // Réparations sans forfait connu : pas de remise. Valable pour une réservation faite entre debut et fin (heure de Paris).
    codePromo: { code: "FIN2026", pourcent: 20, arrondi: 5, debut: "2026-12-28T00:00:00+01:00", fin: "2026-12-31T23:59:59+01:00" },
    joursAffiches: 14, // jours proposés au client
    delaiMinimumMinutes: 60, // on ne peut pas réserver un créneau qui commence dans moins d'une heure
    reserveMinutes: 20, // un créneau est gardé 20 min pendant le paiement, puis libéré s'il n'est pas payé
  },
};

/* ============================================================================
 *  COOKIES / MESURE D'AUDIENCE
 *  Mettez `active: true` uniquement si vous installez un outil de statistiques
 *  qui dépose des cookies (Google Analytics…). La catégorie apparaîtra alors
 *  dans le bandeau cookies et l'outil ne sera chargé qu'après consentement.
 * ========================================================================== */
export const mesureAudience = {
  active: false,
  nomOutil: "[À COMPLÉTER : ex. Google Analytics 4]",
};

/* ============================================================================
 *  OFFRES « CRÉATION DE SITES WEB » (prix indicatifs « à partir de »)
 * ========================================================================== */
export const offresWeb = [
  {
    id: "vitrine",
    nom: "Site vitrine",
    accroche: "Être trouvé et contacté facilement",
    prixDepuis: 250,
    delai: "2 à 3 semaines",
    inclus: [
      "Jusqu'à 5 pages sur mesure",
      "Design responsive mobile-first",
      "Formulaire de contact & carte",
      "Référencement local de base (Google)",
      "Fiche Google Business Profile optimisée",
      "Mentions légales & bandeau cookies RGPD",
      "Formation à la prise en main",
    ],
    misEnAvant: false,
  },
  {
    id: "ecommerce",
    nom: "Boutique en ligne",
    accroche: "Vendre 24 h/24, même quand vous êtes fermé",
    prixDepuis: 850,
    delai: "4 à 6 semaines",
    inclus: [
      "Catalogue produits, variantes & stocks",
      "Paiement sécurisé par carte (Stripe, SumUp…)",
      "Livraison & retrait en boutique",
      "Espace d'administration simple",
      "E-mails de commande automatiques",
      "CGV, rétractation & conformité RGPD",
      "Optimisation SEO des fiches produits",
    ],
    misEnAvant: true,
  },
  {
    id: "sur-mesure",
    nom: "Sur mesure",
    accroche: "Réservation, espace client, application web",
    prixDepuis: null, // null = « Sur devis »
    delai: "Selon le projet",
    inclus: [
      "Analyse de vos besoins et cahier des charges",
      "Prise de rendez-vous en ligne",
      "Espace membre / client",
      "Connexion à vos outils (agenda, CRM, caisse…)",
      "Hébergement et maintenance dédiés",
      "Accompagnement dans la durée",
    ],
    misEnAvant: false,
  },
];

export const forfaitMaintenance = {
  prixMensuel: 39, // € TTC / mois
  inclus: [
    "Hébergement, nom de domaine & certificat HTTPS",
    "Sauvegardes et mises à jour de sécurité",
    "Petites modifications de contenu (jusqu'à 1 h / mois)",
    "Suivi de la visibilité Google",
  ],
};

/* ============================================================================
 *  PROTECTION D'ÉCRAN HYDROGEL (produit phare, découpé sur mesure en boutique)
 *  Liste des marques et modèles : data/hydrogel-modeles.json
 *  prixBarre : ancien prix affiché barré. La loi impose qu'il soit le prix le plus bas
 *  pratiqué dans les 30 jours précédant la promo. afficherPrixBarre: false = « PROMO » sans prix barré.
 * ========================================================================== */
export const hydrogel = {
  afficherPrixBarre: true,
  types: [
    { id: "transparent", nom: "Transparent", detail: "Invisible, protège des rayures et des chocs du quotidien", prix: 14.9, prixBarre: 24.9 },
    { id: "anti-espion", nom: "Anti-espion", detail: "Personne ne lit votre écran : il paraît noir vu de côté", prix: 19.9, prixBarre: 34.9 },
  ],
};

/* ============================================================================
 *  OFFRE AVEC UN TÉLÉPHONE (panier) — prix validés par GCS le 24/12/2026
 *  Quand un téléphone est dans le panier, le panier propose ces articles pour ce modèle,
 *  au prix « prix » (une fois par téléphone). Sans téléphone dans le panier, l'offre disparaît.
 *  prixNormal : prix pratiqué en boutique ; il n'est affiché barré que s'il est plus haut que le prix de l'offre.
 *  Coques : le prix normal dépend du modèle (voir coques ci-dessous) ; null = pas de coque proposée pour ce modèle.
 *  actif: false coupe l'offre partout.
 * ========================================================================== */
export const offreTelephone = {
  actif: true,
  titre: "Pour votre téléphone, à prix réduit",
  articles: [
    { id: "offre-coque", nom: "Coque", detail: "Pour votre modèle, choisie en boutique selon l'arrivage", prix: 6.9 },
    { id: "offre-hydrogel", nom: "Film hydrogel transparent", detail: "Découpé sur mesure et posé par nos soins", prix: 11.9, prixNormal: 14.9 },
    { id: "offre-hydrogel-anti-espion", nom: "Film hydrogel anti-espion", detail: "Écran noir vu de côté, découpé sur mesure et posé", prix: 14.9, prixNormal: 19.9 },
  ] as { id: string; nom: string; detail: string; prix: number; prixNormal?: number }[],
  // Prix normal des coques en boutique selon le modèle (prix du 22/12/2026). Un modèle absent = pas de coque proposée.
  coques: [
    { modeles: /iPhone 1[4-8]/, prix: 9.9 },
    { modeles: /iPhone (12 Pro Max|13)/, prix: 6.9 },
    { modeles: /iPhone (X|XS|11|12|12 mini)$/, prix: 4.9 },
  ] as { modeles: RegExp; prix: number }[],
};

// Offre « 2 coques pour 14,90 € » sur les coques iPhone 14 à 18 (prix du 22/12/2026, décidé par la direction).
// Calculée côté serveur dans le panier et au paiement (ligne « remise-coques »).
export const offreCoques = {
  actif: true,
  modeles: /iPhone (1[4-8]|Air)/,
  taille: 2,
  prixLot: 14.9,
  libelle: "Offre 2 coques iPhone 14 à 18 et Air pour 14,90 €",
};

/* ============================================================================
 *  PRIX AFFICHÉS EN VITRINE (donnés par GCS, novembre 2026)
 *  Mettre null pour masquer un prix.
 * ========================================================================== */
export const prixVitrine = {
  reconditionnesDes: 139 as number | null, // smartphones reconditionnés, « dès »
  simPrepayee: 9.9 as number | null, // cartes SIM prépayées (prix en ,90 comme le reste)
  coquesDes: 9.9 as number | null,
  hydrogel: 14.9 as number | null, // film hydrogel transparent posé
  hydrogelAntiEspion: 19.9 as number | null,
  batteriesExternesDes: 21.9 as number | null, // aligné sur la batterie externe la moins chère du catalogue
};

/* ============================================================================
 *  SERVICES DU QUOTIDIEN (page /services et accueil)
 *  nouveau: true affiche une pastille « Nouveau ».
 *  Les tarifs de carte grise ne sont volontairement pas affichés (annoncés en boutique).
 * ========================================================================== */
export type ServiceProximite = {
  id: string;
  icone: "carte-grise" | "recharge" | "credit" | "avion" | "hotel" | "voiture" | "bus" | "argent" | "colis" | "pcs" | "admin" | "sim";
  nom: string;
  texte: string;
  points: string[];
  nouveau?: boolean;
  groupe: "demarches" | "voyages" | "quotidien";
};

export const servicesProximite: ServiceProximite[] = [
  {
    id: "carte-grise", icone: "carte-grise", groupe: "demarches", nouveau: true,
    nom: "Carte grise",
    texte: "Vos démarches de carte grise faites en boutique, avec vous, sans passer des heures sur internet. Tarif annoncé avant de commencer.",
    points: ["Changement de titulaire", "Changement d'adresse", "Duplicata", "Déclaration de cession", "Déclaration d'achat (professionnels)", "Immatriculation WW"],
  },
  {
    id: "recharge-mobile", icone: "recharge", groupe: "demarches", nouveau: true,
    nom: "Recharge mobile",
    texte: "Rechargez votre forfait ou votre carte prépayée en quelques secondes, en boutique.",
    points: ["SFR, Orange, Free, La Poste Mobile", "Lebara, Lyca, Syma, Libon", "Talk Home, White Calling"],
  },
  {
    id: "transfert-credit", icone: "credit", groupe: "demarches", nouveau: true,
    nom: "Transfert de crédit",
    texte: "Envoyez du crédit téléphone à vos proches, en France et à l'étranger.",
    points: ["Crédit reçu en quelques instants", "Vers de nombreux pays et opérateurs"],
  },
  {
    id: "cartes-sim", icone: "sim", groupe: "demarches",
    nom: "Cartes SIM prépayées",
    texte: "Repartez avec une carte SIM prépayée prête à l'emploi : Orange, Free, SFR.",
    points: ["Packs avec beaucoup de data (jusqu'à 200 Go)", "Activation sur place avec vous"],
  },
  {
    id: "billets-avion", icone: "avion", groupe: "voyages", nouveau: true,
    nom: "Billets d'avion",
    texte: "On cherche et on réserve votre vol avec vous, en boutique.",
    points: ["Comparaison des vols et des horaires", "Paiement et billet sur place"],
  },
  {
    id: "hotels", icone: "hotel", groupe: "voyages", nouveau: true,
    nom: "Hôtels & séjours",
    texte: "On réserve votre hôtel ou votre séjour avec vous.",
    points: ["Pour les vacances ou le travail", "Réservation confirmée sur place"],
  },
  {
    id: "location-voiture", icone: "voiture", groupe: "voyages", nouveau: true,
    nom: "Location de voiture",
    texte: "Une voiture pour les vacances ou le travail, réservée en boutique.",
    points: ["Comparaison des offres", "Réservation sur place"],
  },
  {
    id: "bus-train", icone: "bus", groupe: "voyages", nouveau: true,
    nom: "Billets de bus & train",
    texte: "Vos billets de bus et de train, imprimés ou envoyés sur votre téléphone.",
    points: ["BlaBlaCar Bus", "RegioJet", "CFF (trains suisses)"],
  },
  {
    id: "point-relais", icone: "colis", groupe: "quotidien",
    nom: "Point relais colis",
    texte: "Récupérez et déposez vos colis en boutique, pendant nos horaires d'ouverture.",
    points: ["Retrait avec le code et une pièce d'identité", "Dépôt de vos envois et retours", `Réseau : ${entreprise.partenairePointRelais}`],
  },
  {
    id: "cartes-pcs", icone: "pcs", groupe: "quotidien",
    nom: "Cartes PCS",
    texte: "Achat et rechargement de cartes prépayées PCS Mastercard, pour payer sans compte bancaire.",
    points: ["Vente de cartes et recharges", "Pièce d'identité requise selon le montant"],
  },
  {
    id: "aide-administrative", icone: "admin", groupe: "quotidien",
    nom: "Aide administrative",
    texte: "Démarches en ligne, impressions, scans, envoi de documents : on vous accompagne.",
    points: ["Accompagnement aux démarches en ligne", "Impression, scan et photocopie", "Création d'adresse e-mail et de comptes"],
  },
];
