import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles, Tag, ShieldCheck, Heart } from "lucide-react";
import hero from "@/assets/hero.jpg";
import boot from "@/assets/shoe-boot.jpg";
import heel from "@/assets/shoe-heel.jpg";
import catKids from "@/assets/cat-kids.jpg";
import catPromo from "@/assets/cat-promo.jpg";
import { useStore } from "@/lib/store";
import { ProductCard } from "@/components/site/ProductCard";
import { Reassurance } from "@/components/site/Layout";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Foulée — Chaussures homme, femme et enfant à prix réduits" },
      { name: "description", content: "Baskets, bottes, escarpins, derbies et sandales. Prix en baisse et promotions jusqu'à -40%. Livraison rapide et paiement sécurisé." },
      { property: "og:title", content: "Foulée — Chaussures homme, femme et enfant" },
      { property: "og:description", content: "Découvrez notre nouvelle collection de chaussures avec des réductions exceptionnelles." },
    ],
  }),
  component: Index,
});

function Section({ title, tag, subtitle }: { title: string; tag: "best" | "new" | "love"; subtitle?: string }) {
  const { products } = useStore();
  const list = products.filter((p) => p.tags.includes(tag)).slice(0, 4);
  return (
    <section className="container-page mt-20">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h2 className="text-3xl font-bold md:text-4xl">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        <Link to="/boutique" className="flex items-center gap-1 text-sm font-semibold text-primary">
          Tout voir <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
        {list.map((p) => <ProductCard key={p.slug} p={p} />)}
      </div>
    </section>
  );
}

function PromoSection() {
  const { products } = useStore();
  const promoList = products.filter((p) => !!p.oldPrice).slice(0, 4);
  return (
    <section className="container-page mt-20 rounded-3xl bg-primary/5 p-6 md:p-10 border border-primary/20">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary uppercase tracking-wide">
            <Tag className="h-3.5 w-3.5" /> Offres Spéciales & Prix Réduits
          </div>
          <h2 className="mt-2 text-3xl font-extrabold md:text-4xl">Sélection en Promotion</h2>
          <p className="mt-1 text-sm text-muted-foreground">Profitez de nos réductions exclusives sur une sélection de modèles en cuir et toile.</p>
        </div>
        <Link to="/boutique" search={{ promo: true }} className="flex items-center gap-1 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow transition hover:opacity-95">
          Toutes les promotions <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
        {promoList.map((p) => <ProductCard key={p.slug} p={p} />)}
      </div>
    </section>
  );
}

function Index() {
  const cats = [
    { label: "Homme", img: boot, search: { genre: "Homme" }, subtitle: "Baskets, bottes & derbies" },
    { label: "Femme", img: heel, search: { genre: "Femme" }, subtitle: "Escarpins, bottines & sandales" },
    { label: "Enfant", img: catKids, search: { genre: "Enfant" }, subtitle: "Scratch, bottillons & confort" },
    { label: "Promotions", img: catPromo, search: { promo: true }, subtitle: "Jusqu'à -40% de réduction" },
  ];

  return (
    <>
      <section className="relative overflow-hidden">
        <img
          src={hero}
          alt="Baskets Sahel Duo terracotta collection Foulée"
          width={1600}
          height={912}
          className="h-[78vh] max-h-[760px] min-h-[520px] w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-background/40 to-transparent flex items-center">
          <div className="container-page">
            <div className="max-w-xl">
              <p className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-card/90 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-primary" /> Nouvelle Collection 2026 · Prix en baisse
              </p>
              <h1 className="text-5xl font-extrabold leading-[0.95] md:text-7xl">
                Chaque pas<br />à prix doux.
              </h1>
              <p className="mt-5 text-lg text-foreground/90 font-medium">
                Des chaussures bien faites pour toute la famille. Prix revus à la baisse et jusqu'à <b>-40%</b> sur notre sélection promo.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/boutique" className="rounded-full bg-ink px-7 py-3.5 font-semibold text-ink-foreground transition hover:bg-primary shadow-soft">
                  Découvrir la boutique
                </Link>
                <Link to="/boutique" search={{ promo: true }} className="rounded-full border-2 border-ink bg-background/80 px-7 py-3.5 font-semibold backdrop-blur hover:bg-muted transition">
                  Voir les promotions 🔥
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Reassurance />

      {/* Rubriques par catégories avec vraies photos distinctes */}
      <section className="container-page mt-16">
        <div className="mb-6 text-center md:text-left">
          <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">Nos Univers</h2>
          <p className="mt-1 text-sm text-muted-foreground">Trouvez la paire idéale pour chaque style et chaque membre de la famille.</p>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {cats.map((c) => (
            <Link key={c.label} to="/boutique" search={c.search} className="group relative overflow-hidden rounded-2xl shadow-soft">
              <img
                src={c.img}
                alt={c.label}
                loading="lazy"
                className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur mb-1">
                  {c.label === "Promotions" ? "🔥 Bons plans" : "Collection"}
                </span>
                <p className="font-display text-xl font-bold">{c.label}</p>
                <p className="text-xs text-white/80">{c.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <PromoSection />
      <Section title="Meilleures ventes" tag="best" subtitle="Les modèles plébiscités par nos clients" />
      <Section title="Nouveautés" tag="new" subtitle="Dernières arrivées au catalogue" />
      <Section title="Coups de cœur" tag="love" subtitle="Nos recommandations coup de cœur" />
    </>
  );
}
