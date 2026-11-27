import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Heart, Star, Ruler, Play } from "lucide-react";
import { toast } from "sonner";
import { accessories, avgRating, formatPrice, getProduct } from "@/lib/products";
import { useStore } from "@/lib/store";
import { ProductCard } from "@/components/site/ProductCard";
import { SizeTable } from "@/components/site/SizeTable";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export const Route = createFileRoute("/produit/$slug")({
  loader: ({ params }) => {
    const p = getProduct(params.slug);
    if (!p) throw notFound();
    return { p };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.p.name} — ${loaderData.p.brand} | Foulée` },
          { name: "description", content: loaderData.p.description },
          { property: "og:title", content: `${loaderData.p.name} — ${loaderData.p.brand}` },
          { property: "og:description", content: loaderData.p.description },
          { property: "og:type", content: "product" },
        ]
      : [{ title: "Produit introuvable | Foulée" }, { name: "robots", content: "noindex" }],
    scripts: loaderData
      ? [{
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org", "@type": "Product", name: loaderData.p.name, sku: loaderData.p.ref,
            brand: { "@type": "Brand", name: loaderData.p.brand }, description: loaderData.p.description,
            aggregateRating: { "@type": "AggregateRating", ratingValue: avgRating(loaderData.p).toFixed(1), reviewCount: loaderData.p.reviews.length },
            offers: { "@type": "Offer", price: loaderData.p.price, priceCurrency: "XOF", availability: "https://schema.org/InStock" },
          }),
        }]
      : [],
  }),
  notFoundComponent: () => (
    <div className="container-page py-24 text-center">
      <h1 className="text-3xl font-bold">Produit introuvable</h1>
      <Link to="/boutique" className="mt-4 inline-block text-primary">Retour à la boutique</Link>
    </div>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { p: seed } = Route.useLoaderData();
  const { addToCart, wishlist, toggleWish, products, getProduct: liveProduct } = useStore();
  const p = liveProduct(seed.slug) ?? seed;
  const [color, setColor] = useState(0);
  const [size, setSize] = useState<number | null>(null);
  const [zoom, setZoom] = useState(false);
  const activeColor = p.colors[color] ?? p.colors[0] ?? { name: "Standard", image: "", swatch: "#000" };
  const img = activeColor.image;
  const similar = products.filter((x) => x.slug !== p.slug && (x.style === p.style || x.gender === p.gender)).slice(0, 4);

  const add = () => {
    if (!size) { toast.error("Veuillez choisir une pointure"); return; }
    addToCart({ slug: p.slug, color: activeColor.name, size, qty: 1 });
    toast.success("Ajouté au panier", { description: `${p.name} · ${activeColor.name} · ${size}` });
  };

  return (
    <div className="container-page py-10">
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <div className="overflow-hidden rounded-3xl bg-muted" onMouseEnter={() => setZoom(true)} onMouseLeave={() => setZoom(false)}>
            <img src={img} alt={p.name} className={`aspect-square w-full object-cover transition duration-500 ${zoom ? "scale-150" : ""}`} />
          </div>
          <div className="mt-3 grid grid-cols-4 gap-3">
            {p.colors.map((c, i) => (
              <button key={c.name} onClick={() => setColor(i)} className={`overflow-hidden rounded-xl border-2 ${i === color ? "border-primary" : "border-transparent"}`}>
                <img src={c.image} alt={c.name} className="aspect-square w-full object-cover" />
              </button>
            ))}
            <div className="grid aspect-square place-items-center rounded-xl bg-ink text-ink-foreground">
              <div className="text-center text-xs"><Play className="mx-auto mb-1 h-5 w-5" />Vidéo portée</div>
            </div>
          </div>
        </div>
        <div>
          <p className="text-sm uppercase tracking-widest text-muted-foreground">{p.brand} · Réf. {p.ref}</p>
          <h1 className="mt-2 text-4xl font-extrabold md:text-5xl">{p.name}</h1>
          <p className="mt-2 flex items-center gap-1 text-sm">
            {[1, 2, 3, 4, 5].map((s) => <Star key={s} className={`h-4 w-4 ${s <= Math.round(avgRating(p)) ? "fill-sand text-sand" : "text-border"}`} />)}
            <span className="ml-1 text-muted-foreground">{avgRating(p).toFixed(1)} ({p.reviews.length} avis)</span>
          </p>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-bold">{formatPrice(p.price)}</span>
            {p.oldPrice && <span className="text-lg text-muted-foreground line-through">{formatPrice(p.oldPrice)}</span>}
          </div>
          <p className="mt-5 text-foreground/80">{p.description}</p>

          <p className="mt-8 text-sm font-semibold">Couleur : {p.colors[color]!.name}</p>
          <div className="mt-2 flex gap-2">
            {p.colors.map((c, i) => (
              <button key={c.name} onClick={() => setColor(i)} aria-label={c.name} style={{ background: c.swatch }}
                className={`h-9 w-9 rounded-full border-2 ${i === color ? "ring-2 ring-primary ring-offset-2" : ""}`} />
            ))}
          </div>

          <div className="mt-8 flex items-center justify-between">
            <p className="text-sm font-semibold">Pointure (EU)</p>
            <Dialog>
              <DialogTrigger className="flex items-center gap-1 text-sm text-primary underline"><Ruler className="h-4 w-4" />Guide des tailles</DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Guide des tailles</DialogTitle></DialogHeader>
                <SizeTable />
              </DialogContent>
            </Dialog>
          </div>
          <div className="mt-2 grid grid-cols-5 gap-2">
            {Object.entries(p.stock).map(([s, q]) => {
              const n = Number(s);
              const out = q === 0;
              return (
                <button key={s} disabled={out} onClick={() => setSize(n)}
                  className={`relative rounded-lg border py-2.5 text-sm ${out ? "cursor-not-allowed text-muted-foreground line-through opacity-50" : size === n ? "border-ink bg-ink text-ink-foreground" : "hover:border-ink"}`}>
                  {s}
                  {!out && q <= 2 && <span className="absolute -top-1.5 right-1 h-2 w-2 rounded-full bg-primary" />}
                </button>
              );
            })}
          </div>
          {size && (
            <p className="mt-2 text-sm">
              {(p.stock[size] ?? 0) <= 2 ? <span className="text-primary">Plus que {p.stock[size]} en stock !</span> : <span className="text-success">En stock</span>}
            </p>
          )}

          <div className="mt-8 flex gap-3">
            <button onClick={add} className="flex-1 rounded-full bg-ink py-4 font-semibold text-ink-foreground transition hover:bg-primary">Ajouter au panier</button>
            <button onClick={() => toggleWish(p.slug)} aria-label="Wishlist" className="grid w-14 place-items-center rounded-full border">
              <Heart className={wishlist.includes(p.slug) ? "fill-primary text-primary" : ""} />
            </button>
          </div>

          <div className="mt-8 rounded-2xl bg-muted p-5">
            <p className="text-sm font-semibold">Complétez votre achat</p>
            {accessories.map((a) => (
              <div key={a.name} className="mt-3 flex justify-between text-sm"><span>{a.name}</span><span className="font-semibold">{formatPrice(a.price)}</span></div>
            ))}
          </div>
        </div>
      </div>

      <section className="mt-20">
        <h2 className="text-2xl font-bold">Avis clients</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {p.reviews.map((r) => (
            <div key={r.author} className="rounded-2xl border bg-card p-5">
              <div className="flex">{[1, 2, 3, 4, 5].map((s) => <Star key={s} className={`h-4 w-4 ${s <= r.rating ? "fill-sand text-sand" : "text-border"}`} />)}</div>
              <p className="mt-3 text-sm">{r.text}</p>
              <p className="mt-3 text-xs font-semibold text-muted-foreground">{r.author}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-20">
        <h2 className="text-2xl font-bold">Produits similaires</h2>
        <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4">
          {similar.map((x) => <ProductCard key={x.slug} p={x} />)}
        </div>
      </section>
    </div>
  );
}
