import sneaker from "@/assets/shoe-sneaker.jpg";
import boot from "@/assets/shoe-boot.jpg";
import heel from "@/assets/shoe-heel.jpg";
import hero from "@/assets/hero.jpg";

import shoeKidsSneaker from "@/assets/shoe-kids-sneaker.jpg";
import shoeKidsBoots from "@/assets/shoe-kids-boots.jpg";
import shoeKidsSandals from "@/assets/shoe-kids-sandals.jpg";
import shoeMenDerby from "@/assets/shoe-men-derby.jpg";
import shoeMenLoafer from "@/assets/shoe-men-loafer.jpg";
import shoeMenSneaker from "@/assets/shoe-men-sneaker.jpg";
import shoeWomenHeel from "@/assets/shoe-women-heel.jpg";
import shoeWomenBoot from "@/assets/shoe-women-boot.jpg";
import shoeWomenSandals from "@/assets/shoe-women-sandals.jpg";
import shoeWomenSneaker from "@/assets/shoe-women-sneaker.jpg";
import catKids from "@/assets/cat-kids.jpg";
import catPromo from "@/assets/cat-promo.jpg";

export { catKids, catPromo, hero, boot, heel, sneaker };

export type Gender = "Homme" | "Femme" | "Enfant" | "Unisex";
export type Style = "Baskets" | "Bottes" | "Escarpins" | "Sandales" | "Ville" | "Sport";
export type Material = "Cuir" | "Toile" | "Synthétique";

export interface Review {
  author: string;
  rating: number;
  text: string;
}

export interface Product {
  slug: string;
  name: string;
  brand: string;
  ref: string;
  price: number;
  oldPrice?: number;
  gender: Gender;
  style: Style;
  material: Material;
  colors: { name: string; swatch: string; image: string }[];
  stock: Record<number, number>;
  popularity: number;
  createdAt: string;
  tags: ("best" | "new" | "love")[];
  description: string;
  reviews: Review[];
}

const sizesAdult = (base: number[]) =>
  Object.fromEntries([36, 37, 38, 39, 40, 41, 42, 43, 44, 45].map((s, i) => [s, base[i % base.length] ?? 2]));
const sizesKid = Object.fromEntries([28, 29, 30, 31, 32, 33, 34, 35].map((s, i) => [s, ((i * 3) % 7) + 1]));

const reviews: Review[] = [
  { author: "Aïcha K.", rating: 5, text: "Très confortables dès le premier jour, pointure parfaite et cuir de qualité." },
  { author: "Marc D.", rating: 5, text: "Finition impeccable, livraison rapide en 48h. Excellent rapport qualité-prix." },
  { author: "Fatou S.", rating: 4, text: "Exactement comme sur les photos, légères et très élégantes." },
];

export const products: Product[] = [
  // --- ENFANTS ---
  {
    slug: "mini-atlas",
    name: "Mini Atlas Scratch",
    brand: "Foulée Kids",
    ref: "FL-K100",
    price: 12500,
    oldPrice: 18000,
    gender: "Enfant",
    style: "Baskets",
    material: "Synthétique",
    popularity: 92,
    createdAt: "2026-10-15",
    tags: ["best", "new"],
    colors: [
      { name: "Blanc & Jaune", swatch: "oklch(0.97 0 0)", image: shoeKidsSneaker },
      { name: "Terracotta", swatch: "oklch(0.58 0.15 40)", image: hero },
    ],
    stock: sizesKid,
    description: "Baskets légères pour enfants avec fermeture scratch ultra pratique, bout renforcé et semelle souple antidérapante.",
    reviews,
  },
  {
    slug: "loustic-aventure",
    name: "Loustic Bottillon Aventure",
    brand: "Foulée Kids",
    ref: "FL-K102",
    price: 15000,
    oldPrice: 22000,
    gender: "Enfant",
    style: "Bottes",
    material: "Cuir",
    popularity: 88,
    createdAt: "2026-10-18",
    tags: ["love", "best"],
    colors: [
      { name: "Chameau", swatch: "oklch(0.62 0.12 55)", image: shoeKidsBoots },
    ],
    stock: sizesKid,
    description: "Bottillons montants en cuir souple pour protéger les chevilles des petits explorateurs tout en garantissant un confort maximal.",
    reviews,
  },
  {
    slug: "bambino-soleil",
    name: "Bambino Sandales d'Été",
    brand: "Foulée Kids",
    ref: "FL-K103",
    price: 9900,
    oldPrice: 14000,
    gender: "Enfant",
    style: "Sandales",
    material: "Cuir",
    popularity: 84,
    createdAt: "2026-10-22",
    tags: ["new"],
    colors: [
      { name: "Miel", swatch: "oklch(0.72 0.14 70)", image: shoeKidsSandals },
    ],
    stock: sizesKid,
    description: "Sandales aérées et ergonomiques avec semelle moelleuse pour garder les pieds au frais durant les journées ensoleillées.",
    reviews,
  },

  // --- HOMME ---
  {
    slug: "atlas-cuir-blanc",
    name: "Atlas Cuir Classic",
    brand: "Foulée",
    ref: "FL-1001",
    price: 24000,
    oldPrice: 32000,
    gender: "Unisex",
    style: "Baskets",
    material: "Cuir",
    popularity: 98,
    createdAt: "2026-10-20",
    tags: ["best", "new"],
    colors: [
      { name: "Blanc Pur", swatch: "oklch(0.97 0 0)", image: sneaker },
      { name: "Terracotta", swatch: "oklch(0.58 0.15 40)", image: hero },
    ],
    stock: sizesAdult([4, 2, 6, 2, 8, 3, 5]),
    description: "La basket minimaliste en cuir pleine fleur, semelle cousue et doublure respirante. Un intemporel chic et décontracté.",
    reviews,
  },
  {
    slug: "sahel-terracotta",
    name: "Sahel Duo Retro Sport",
    brand: "Foulée",
    ref: "FL-1002",
    price: 26000,
    oldPrice: 38000,
    gender: "Homme",
    style: "Sport",
    material: "Cuir",
    popularity: 95,
    createdAt: "2026-09-12",
    tags: ["best", "love"],
    colors: [
      { name: "Terracotta & Beige", swatch: "oklch(0.58 0.15 40)", image: shoeMenSneaker },
      { name: "Blanc", swatch: "oklch(0.97 0 0)", image: sneaker },
    ],
    stock: sizesAdult([3, 5, 2, 7, 2, 4]),
    description: "Inspirée des modèles des années 80, association de cuir lisse et suède pour un style urbain affirmé.",
    reviews,
  },
  {
    slug: "chelsea-noisette",
    name: "Chelsea Noisette Héritage",
    brand: "Maison Kora",
    ref: "MK-2040",
    price: 36000,
    oldPrice: 48000,
    gender: "Homme",
    style: "Bottes",
    material: "Cuir",
    popularity: 89,
    createdAt: "2026-08-01",
    tags: ["love"],
    colors: [
      { name: "Noisette Patiné", swatch: "oklch(0.45 0.09 50)", image: boot },
    ],
    stock: sizesAdult([2, 3, 1, 1, 4]),
    description: "Bottine Chelsea en cuir patiné à la main, élastiques latéraux robustes et semelle d'usure crantée.",
    reviews,
  },
  {
    slug: "derby-ville",
    name: "Derby Ville Richelieu",
    brand: "Djeli",
    ref: "DJ-5100",
    price: 32000,
    oldPrice: 45000,
    gender: "Homme",
    style: "Ville",
    material: "Cuir",
    popularity: 78,
    createdAt: "2026-06-10",
    tags: ["new"],
    colors: [
      { name: "Noir Glacé", swatch: "oklch(0.18 0 0)", image: shoeMenDerby },
      { name: "Marron Foncé", swatch: "oklch(0.35 0.08 40)", image: boot },
    ],
    stock: sizesAdult([2, 4, 3, 2, 3]),
    description: "Derby classique habillé, cuir pleine fleur surpiqué, idéal pour les costumes, cérémonies et réunions d'affaires.",
    reviews,
  },
  {
    slug: "mocassin-riviera",
    name: "Mocassin Riviera Suède",
    brand: "Maison Kora",
    ref: "MK-2055",
    price: 28000,
    oldPrice: 39000,
    gender: "Homme",
    style: "Ville",
    material: "Cuir",
    popularity: 86,
    createdAt: "2026-10-05",
    tags: ["best"],
    colors: [
      { name: "Sable Fauve", swatch: "oklch(0.55 0.10 60)", image: shoeMenLoafer },
    ],
    stock: sizesAdult([3, 2, 4, 3, 2]),
    description: "Mocassins en cuir velours ultra souples, avec semelle à picots offrant confort et allure méditerranéenne chic.",
    reviews,
  },

  // --- FEMME ---
  {
    slug: "escarpin-nuit",
    name: "Escarpin Nuit Stiletto",
    brand: "Maison Kora",
    ref: "MK-3011",
    price: 29000,
    oldPrice: 42000,
    gender: "Femme",
    style: "Escarpins",
    material: "Cuir",
    popularity: 91,
    createdAt: "2026-10-28",
    tags: ["new", "best"],
    colors: [
      { name: "Noir Intense", swatch: "oklch(0.18 0 0)", image: heel },
    ],
    stock: sizesAdult([5, 2, 4, 1, 3]),
    description: "Escarpin pointu raffiné, talon fin de 8 cm avec cambrure étudiée et semelle intérieure moussée pour danser jusqu'au matin.",
    reviews,
  },
  {
    slug: "escarpin-bellissima",
    name: "Escarpin Bellissima Nude",
    brand: "Maison Kora",
    ref: "MK-3025",
    price: 27500,
    oldPrice: 36000,
    gender: "Femme",
    style: "Escarpins",
    material: "Cuir",
    popularity: 87,
    createdAt: "2026-10-14",
    tags: ["love"],
    colors: [
      { name: "Beige Poudré", swatch: "oklch(0.85 0.05 60)", image: shoeWomenHeel },
    ],
    stock: sizesAdult([4, 3, 5, 2, 2]),
    description: "Escarpin nude élégant à talon bloc stable de 6,5 cm. Un basique indispensable pour illuminer toutes vos tenues.",
    reviews,
  },
  {
    slug: "atlas-femme",
    name: "Atlas City White Femme",
    brand: "Foulée",
    ref: "FL-1010",
    price: 19500,
    oldPrice: 28000,
    gender: "Femme",
    style: "Baskets",
    material: "Toile",
    popularity: 85,
    createdAt: "2026-10-30",
    tags: ["new"],
    colors: [
      { name: "Blanc & Pastel", swatch: "oklch(0.97 0 0)", image: shoeWomenSneaker },
    ],
    stock: sizesAdult([6, 4, 3, 2, 4]),
    description: "Baskets féminines légères, lavables et respirantes. Semelle amortissante pour marcher des kilomètres sans fatigue.",
    reviews,
  },
  {
    slug: "boot-desert",
    name: "Desert Boot Safari",
    brand: "Djeli",
    ref: "DJ-5005",
    price: 31000,
    oldPrice: 44000,
    gender: "Femme",
    style: "Bottes",
    material: "Cuir",
    popularity: 82,
    createdAt: "2026-07-15",
    tags: ["love"],
    colors: [
      { name: "Brun Noisette", swatch: "oklch(0.45 0.09 50)", image: shoeWomenBoot },
    ],
    stock: sizesAdult([3, 2, 2, 3, 1]),
    description: "Bottines en cuir gras souple avec surpiqûres artisanales, idéales pour un look bohème chic en toutes saisons.",
    reviews,
  },
  {
    slug: "sandale-lagune",
    name: "Sandale Lagune Tressée",
    brand: "Djeli",
    ref: "DJ-5020",
    price: 16500,
    oldPrice: 24000,
    gender: "Femme",
    style: "Sandales",
    material: "Cuir",
    popularity: 80,
    createdAt: "2026-09-01",
    tags: ["best"],
    colors: [
      { name: "Cognac Naturel", swatch: "oklch(0.52 0.12 45)", image: shoeWomenSandals },
    ],
    stock: sizesAdult([4, 5, 3, 2, 1]),
    description: "Sandales plates à lanières de cuir tressées main, bride cheville ajustable et semelle intérieure anatomique.",
    reviews,
  },
];

export const accessories = [
  { name: "Kit d'entretien cuir", price: 4500 },
  { name: "Chaussettes coton bio (x3)", price: 3000 },
  { name: "Spray imperméabilisant", price: 3500 },
];

export const sizeGuide = [
  { eu: 28, uk: 10, us: 10.5, cm: 17.5 },
  { eu: 30, uk: 11.5, us: 12, cm: 19 },
  { eu: 32, uk: 13, us: 13.5, cm: 20 },
  { eu: 34, uk: 1.5, us: 2.5, cm: 21.5 },
  { eu: 36, uk: 3.5, us: 5, cm: 22.5 },
  { eu: 37, uk: 4, us: 6, cm: 23.5 },
  { eu: 38, uk: 5, us: 7, cm: 24 },
  { eu: 39, uk: 6, us: 7.5, cm: 25 },
  { eu: 40, uk: 6.5, us: 8, cm: 25.5 },
  { eu: 41, uk: 7.5, us: 8.5, cm: 26 },
  { eu: 42, uk: 8, us: 9, cm: 27 },
  { eu: 43, uk: 9, us: 10, cm: 27.5 },
  { eu: 44, uk: 9.5, us: 10.5, cm: 28 },
  { eu: 45, uk: 10.5, us: 11.5, cm: 29 },
];

export const PROMO_CODES: Record<string, number> = { BIENVENUE10: 0.1, FOULEE20: 0.2 };
export const FREE_SHIPPING_THRESHOLD = 35000;

export const shippingOptions = [
  { id: "standard", label: "Livraison standard (3-5 jours)", price: 2000 },
  { id: "express", label: "Express (24-48h)", price: 3500 },
  { id: "relais", label: "Retrait en point relais", price: 1000 },
];

export const formatPrice = (n: number) => new Intl.NumberFormat("fr-FR").format(n) + " FCFA";
export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
export const avgRating = (p: Product) => p.reviews.reduce((a, r) => a + r.rating, 0) / p.reviews.length;

export const productImages: Record<string, string> = {
  sneaker,
  boot,
  heel,
  hero,
  "shoe-kids-sneaker": shoeKidsSneaker,
  "shoe-kids-boots": shoeKidsBoots,
  "shoe-kids-sandals": shoeKidsSandals,
  "shoe-men-derby": shoeMenDerby,
  "shoe-men-loafer": shoeMenLoafer,
  "shoe-men-sneaker": shoeMenSneaker,
  "shoe-women-heel": shoeWomenHeel,
  "shoe-women-boot": shoeWomenBoot,
  "shoe-women-sandals": shoeWomenSandals,
  "shoe-women-sneaker": shoeWomenSneaker,
  "cat-kids": catKids,
  "cat-promo": catPromo,
};

export interface ProductRow {
  slug: string;
  name: string;
  brand: string;
  ref: string;
  price: number;
  old_price: number | null;
  gender: string;
  style: string;
  material: string;
  colors: unknown;
  popularity: number;
  tags: string[];
  description: string;
  created_at: string;
}
export interface StockRow {
  product_slug: string;
  size: number;
  qty: number;
}

/** Builds catalogue products from database rows (images are bundled assets keyed by name or direct URLs). */
export function rowsToProducts(rows: ProductRow[], stock: StockRow[]): Product[] {
  return rows.map((r) => {
    const rawColors = Array.isArray(r.colors) ? r.colors : [];
    const colors = rawColors.map((c: { name: string; swatch: string; image: string }) => {
      let resolved = sneaker;
      if (c.image) {
        if (c.image.startsWith("http") || c.image.startsWith("/") || c.image.startsWith("data:")) {
          resolved = c.image;
        } else if (productImages[c.image]) {
          resolved = productImages[c.image]!;
        }
      }
      return {
        name: c.name,
        swatch: c.swatch,
        image: resolved,
      };
    });
    const st: Record<number, number> = {};
    for (const s of stock) if (s.product_slug === r.slug) st[s.size] = s.qty;
    return {
      slug: r.slug,
      name: r.name,
      brand: r.brand,
      ref: r.ref,
      price: r.price,
      ...(r.old_price ? { oldPrice: r.old_price } : {}),
      gender: r.gender as Gender,
      style: r.style as Style,
      material: r.material as Material,
      colors: colors.length > 0 ? colors : [{ name: "Standard", swatch: "#000", image: sneaker }],
      stock: st,
      popularity: r.popularity,
      createdAt: r.created_at,
      tags: r.tags as Product["tags"],
      description: r.description,
      reviews,
    };
  });
}
