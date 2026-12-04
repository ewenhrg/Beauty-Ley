import type { Tables } from "./types";

/**
 * Initial catalogue, derived from the salon's published price list
 * (`src/data/services.ts`). Durations and the team are starting values meant to
 * be adjusted from the admin area — nothing here is hard-wired into the app.
 */

type Seed = { [K in keyof Tables]: Tables[K][] };

const CATEGORIES: Array<{
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
}> = [
  {
    id: "cat-coiffure",
    name: "Coiffure",
    slug: "coiffure",
    description: "Coupe, brushing, coiffage et soins profonds.",
    image: "/images/work/hair-styling.jpg",
  },
  {
    id: "cat-coloration",
    name: "Coloration & balayage",
    slug: "coloration",
    description: "Couleur, racines, ombré, balayage et highlights.",
    image: "/images/work/hair-balayage.jpg",
  },
  {
    id: "cat-manucure",
    name: "Manucure",
    slug: "manucure",
    description: "Manucure, semi-permanent, gel, extensions et nail art.",
    image: "/images/work/nails-french-almond.jpg",
  },
  {
    id: "cat-pedicure",
    name: "Pédicure",
    slug: "pedicure",
    description: "Pédicure classique, spa et vernis longue tenue.",
    image: "/images/salon/pedicure-detail.jpg",
  },
  {
    id: "cat-cils",
    name: "Extensions de cils",
    slug: "cils",
    description: "Cil à cil, volume russe et méga volume.",
    image: "/images/work/portrait-volume.jpg",
  },
  {
    id: "cat-sourcils",
    name: "Regard & sourcils",
    slug: "sourcils",
    description: "Browlift, teinture et rehaussement de cils.",
    image: "/images/work/lashes-brow.jpg",
  },
  {
    id: "cat-pmu",
    name: "Maquillage permanent",
    slug: "maquillage-permanent",
    description: "Microblading, candy lips et inter-cils.",
    image: "/images/work/portrait-brows.jpg",
  },
  {
    id: "cat-epilation",
    name: "Épilation",
    slug: "epilation",
    description: "Visage, corps et maillot à la cire.",
    image: "/images/work/waxing-esthetics.png",
  },
  {
    id: "cat-soins",
    name: "Soins & massages",
    slug: "soins",
    description: "Soins du visage, massages et rituels du corps.",
    image: "/images/work/body-care-massage.png",
  },
];

type ServiceSeed = [
  id: string,
  name: string,
  duration: number,
  price: number,
  kind: "fixed" | "from",
  description: string,
];

const SERVICES: Record<string, ServiceSeed[]> = {
  "cat-coiffure": [
    ["svc-brushing-court", "Shampoing + brushing — cheveux courts", 45, 600, "from", "Shampoing sur mesure, soin express et brushing."],
    ["svc-brushing-mi-long", "Shampoing + brushing — mi-longs", 60, 750, "from", "Shampoing, soin et brushing volume ou lisse."],
    ["svc-brushing-long", "Shampoing + brushing — longs", 75, 900, "from", "Shampoing, soin et brushing longue tenue."],
    ["svc-brushing-extra", "Shampoing + brushing — extra longs", 90, 1100, "from", "Pour les longueurs au-delà du milieu du dos."],
    ["svc-coupe", "Coupe", 45, 500, "from", "Coupe personnalisée, shampoing inclus."],
    ["svc-frange", "Bang", 20, 300, "from", "Création ou rafraîchissement de frange."],
    ["svc-soin-cheveux", "Soin profond", 40, 300, "from", "Masque restructurant et modelage du cuir chevelu."],
    ["svc-coupe-homme", "Coupe seul homme", 45, 900, "from", "Coupe, contours et coiffage."],
    ["svc-coupe-homme-shampoing", "Coupe homme + shampoing", 60, 1200, "from", "Coupe homme avec shampoing."],
    ["svc-barbe", "Barbe", 30, 400, "from", "Taille, contours et soin de la barbe."],
  ],
  "cat-coloration": [
    ["svc-couleur-court", "Couleur + brushing — cheveux courts", 120, 2300, "from", "Coloration complète, shampoing et brushing."],
    ["svc-couleur-mi-long", "Couleur + brushing — mi-longs", 150, 3100, "from", "Coloration complète, shampoing et brushing."],
    ["svc-couleur-long", "Couleur + brushing — longs", 180, 4500, "from", "Coloration complète, shampoing et brushing."],
    ["svc-racine", "Retouche racines", 90, 2000, "from", "Reprise de racines et brushing."],
    ["svc-patine", "Patine / gloss", 60, 1800, "from", "Neutralisation et brillance."],
    ["svc-ombre", "Ombré hair", 180, 4500, "from", "Dégradé de longueurs, patine incluse."],
    ["svc-balayage", "Balayage", 210, 5000, "from", "Éclaircissement main levée, patine incluse."],
    ["svc-highlight", "Highlights", 240, 7000, "from", "Mèches complètes, patine incluse."],
  ],
  "cat-manucure": [
    ["svc-manucure-simple", "Manucure simple", 45, 1100, "fixed", "Mise en forme, cuticules et vernis classique."],
    ["svc-manucure-semi", "Manucure semi-permanent", 60, 1500, "fixed", "Manucure complète et vernis semi-permanent."],
    ["svc-manucure-gel", "Manucure gel", 75, 1750, "fixed", "Renforcement gel et finition longue tenue."],
    ["svc-manucure-extensions", "Manucure extensions", 105, 2050, "fixed", "Pose d'extensions, forme et longueur au choix."],
    ["svc-remplissage", "Remplissage", 75, 1800, "fixed", "Remplissage sur une pose existante (max 3 semaines)."],
    ["svc-depose-semi", "Dépose semi-permanent", 30, 400, "fixed", "Dépose douce du vernis semi-permanent."],
    ["svc-depose-gel", "Dépose gel", 30, 600, "fixed", "Dépose douce du gel et soin des ongles naturels."],
    ["svc-nail-art", "Nail art", 30, 150, "from", "Décoration à la demande, tarif selon la complexité."],
    ["svc-babyboomer", "Babyboomer / French", 15, 250, "fixed", "French ou babyboomer en finition."],
    ["svc-manucure-homme", "Manucure homme", 45, 1500, "fixed", "Mise en forme, cuticules et finition mate."],
  ],
  "cat-pedicure": [
    ["svc-pedicure-simple", "Pédicure simple", 45, 1100, "fixed", "Remise en forme de l'ongle, nettoyage de la plaque et soin des cuticules."],
    ["svc-pedicure-semi", "Pédicure semi-permanent", 60, 1500, "fixed", "Pédicure complète et vernis semi-permanent."],
    ["svc-pedicure-gel", "Pédicure gel", 75, 1700, "fixed", "Renforcement gel et finition longue tenue."],
    ["svc-spa-pedicure", "Spa pédicure", 60, 1500, "fixed", "Mise en forme, cuticules, nettoyage, gommage et hydratation."],
    ["svc-spa-pedicure-semi", "Spa pédicure + semi-permanent", 90, 1900, "fixed", "Le rituel spa avec vernis semi-permanent."],
    ["svc-spa-pedicure-gel", "Spa pédicure + gel", 105, 2200, "fixed", "Le rituel spa avec finition gel."],
    ["svc-depose-pedi-semi", "Dépose semi-permanent", 20, 200, "fixed", "Dépose douce du vernis semi-permanent."],
    ["svc-depose-pedi-gel", "Dépose gel", 30, 400, "fixed", "Dépose douce du gel."],
    ["svc-pedicure-homme", "Pédicure homme", 60, 1600, "fixed", "Pédicure complète et soin des talons."],
    ["svc-spa-pedicure-homme", "Spa pédicure homme", 75, 2200, "fixed", "Spa pédicure complet pour homme."],
  ],
  "cat-cils": [
    ["svc-cils-cil-a-cil", "Cil à cil — pose complète", 120, 1900, "fixed", "Une extension par cil naturel, effet mascara."],
    ["svc-cils-mix", "Mix volume — pose complète", 135, 2100, "fixed", "Cil à cil et volume mêlés, rendu naturel et dense."],
    ["svc-cils-russe", "Volume russe 2-3D — pose complète", 150, 2400, "fixed", "Bouquets légers, regard intense."],
    ["svc-cils-russe-45", "Volume russe 4-5D — pose complète", 165, 2600, "fixed", "Volume soutenu, effet fourni."],
    ["svc-cils-mega", "Méga volume 6-7D — pose complète", 180, 2800, "fixed", "Volume maximal, effet couture."],
    ["svc-cils-comblage-cil", "Comblage cil à cil", 90, 1700, "fixed", "Remplissage sous 21 jours."],
    ["svc-cils-comblage-russe", "Comblage volume russe", 105, 2200, "fixed", "Remplissage sous 21 jours."],
    ["svc-cils-depose", "Dépose de cils", 30, 300, "fixed", "Retrait des extensions et soin des cils naturels."],
  ],
  "cat-sourcils": [
    ["svc-browlift", "Browlift", 60, 1500, "fixed", "Restructuration et fixation des sourcils."],
    ["svc-rehaussement", "Rehaussement de cils", 60, 1500, "fixed", "Courbure durable des cils naturels."],
    ["svc-teinture", "Teinture cils ou sourcils", 30, 500, "fixed", "Coloration végétale, effet intensifié."],
    ["svc-epilation-sourcils", "Épilation des sourcils", 20, 450, "fixed", "Dessin et épilation à la cire ou à la pince."],
  ],
  "cat-pmu": [
    ["svc-microblading", "Microblading sourcils", 180, 9900, "fixed", "Dessin poil à poil, retouche à prévoir sous 2 mois."],
    ["svc-candy-lips", "Candy lips", 180, 9000, "fixed", "Maquillage permanent des lèvres, effet teinté."],
    ["svc-inter-cils", "Inter-cils", 120, 6000, "fixed", "Densification de la ligne de cils."],
    ["svc-pmu-retouche", "Retouche (sous 2 mois)", 90, 5000, "fixed", "Retouche de tout maquillage permanent réalisé au studio."],
  ],
  "cat-epilation": [
    ["svc-epil-sourcils", "Épilation sourcils", 20, 450, "fixed", "Dessin et épilation à la cire ou à la pince."],
    ["svc-epil-levres", "Épilation lèvres", 15, 300, "fixed", "Épilation à la cire."],
    ["svc-epil-joues", "Épilation joues", 15, 500, "fixed", "Épilation à la cire."],
    ["svc-epil-visage", "Épilation visage complet", 30, 1300, "fixed", "Sourcils, lèvres, joues et menton."],
    ["svc-epil-aisselles", "Épilation aisselles", 15, 450, "fixed", "Épilation à la cire."],
    ["svc-epil-demi-bras", "Épilation demi-bras", 20, 650, "fixed", "Épilation à la cire."],
    ["svc-epil-bras", "Épilation bras complets", 30, 1000, "fixed", "Épilation à la cire."],
    ["svc-epil-jambes", "Épilation jambes complètes", 45, 1200, "fixed", "Épilation à la cire."],
    ["svc-epil-demi-jambes", "Épilation demi-jambes", 30, 700, "fixed", "Épilation à la cire."],
    ["svc-epil-maillot", "Épilation maillot simple", 20, 1200, "fixed", "Épilation à la cire."],
    ["svc-epil-bresilienne", "Épilation brésilienne", 30, 700, "fixed", "Épilation à la cire."],
    ["svc-epil-integral", "Épilation maillot intégral", 40, 1200, "fixed", "Épilation à la cire."],
    ["svc-epil-interfessier", "Épilation interfessier", 15, 300, "fixed", "Épilation à la cire."],
    ["svc-epil-dos", "Épilation dos", 45, 300, "from", "Épilation à la cire, tarif selon la zone."],
  ],
  "cat-soins": [
    ["svc-soin-visage", "Soins du visage", 60, 2500, "fixed", "Nettoyage profond, sérum et massage."],
    ["svc-massage-30", "Massage relaxant — 30 min", 30, 1800, "fixed", "Détente du dos et des épaules."],
    ["svc-massage-60", "Massage relaxant — 1 h", 60, 2200, "fixed", "Massage complet du corps."],
    ["svc-maderotherapie", "Massage madérothérapie", 60, 1900, "fixed", "Modelage aux instruments de bois."],
    ["svc-lifting-colombien", "Lifting colombien fessier", 60, 1400, "fixed", "Modelage remodelant et drainant."],
  ],
};

function toMinutes(label: string) {
  const [hours, minutes] = label.split(":").map(Number);
  return hours * 60 + minutes;
}

export function buildSeed(now = new Date()): Seed {
  const timestamp = now.toISOString();

  const service_categories = CATEGORIES.map((category, index) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: category.image,
    sort_order: index,
    active: true,
  }));

  const services = Object.entries(SERVICES).flatMap(([categoryId, list]) =>
    list.map(([id, name, duration, price, priceKind, description], index) => ({
      id,
      category_id: categoryId,
      name,
      description,
      duration_min: duration,
      buffer_min: 10,
      price,
      price_kind: priceKind,
      image: null,
      sort_order: index,
      active: true,
      booking_channel: "whatsapp" as const,
      online_weekdays: [] as number[],
    })),
  );

  const staff: Seed["staff"] = [];
  const staff_services: Seed["staff_services"] = [];
  const staff_schedules: Seed["staff_schedules"] = [];

  // Friday is the salon's weekly closing day.
  const business_hours = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
    id: `hours-${weekday}`,
    weekday,
    open_min: toMinutes("10:00"),
    close_min: toMinutes("20:00"),
    closed: weekday === 5,
  }));

  const settings = [
    {
      id: "settings",
      slot_granularity_min: 15,
      min_notice_min: 60,
      max_advance_days: 60,
      cancellation_window_hours: 24,
      auto_confirm: true,
      payment_mode: "onsite" as const,
      deposit_percent: 30,
      booking_terms:
        "Merci d'arriver 5 minutes avant votre rendez-vous. L'annulation est gratuite jusqu'à 24 h avant le créneau réservé.",
      salon_email: null,
      salon_phone: null,
      updated_at: timestamp,
    },
  ];

  return {
    service_categories,
    services,
    staff,
    staff_services,
    staff_schedules,
    staff_time_off: [],
    business_hours,
    business_closures: [],
    customers: [],
    appointments: [],
    notifications: [],
    settings,
    admin_users: [],
    banner_settings: [{ id: "banner", enabled: false }],
    banner_offers: [],
    flyer_settings: [{ id: "flyer", enabled: false }],
    flyer_offers: [],
    // Nothing overridden at first: the site shows its shipped photos.
    site_content: [],
  };
}
