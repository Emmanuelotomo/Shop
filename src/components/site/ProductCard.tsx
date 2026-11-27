import { Link } from "@tanstack/react-router";
import { Heart, Star } from "lucide-react";
import { avgRating, formatPrice, type Product } from "@/lib/products";
import { useStore } from "@/lib/store";

export function ProductCard({ p }: { p: Product }) {
  const { wishlist, toggleWish } = useStore();
  const liked = wishlist.includes(p.slug);
  return (
    <div className="group relative">
      <Link to="/produit/$slug" params={{ slug: p.slug }} className="block overflow-hidden rounded-2xl bg-muted">
        <img src={p.colors[0]!.image} alt={p.name} loading="lazy" width={816} height={816}
          className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105" />
      </Link>
      {p.oldPrice && (
        <span className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">
          -{Math.round((1 - p.price / p.oldPrice) * 100)}%
        </span>
      )}
      <button onClick={() => toggleWish(p.slug)} aria-label="Ajouter à la wishlist"
        className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-card shadow-soft">
        <Heart className={`h-4 w-4 ${liked ? "fill-primary text-primary" : ""}`} />
      </button>
      <div className="mt-3 flex items-start justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">{p.brand}</p>
          <Link to="/produit/$slug" params={{ slug: p.slug }} className="font-semibold hover:text-primary">{p.name}</Link>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Star className="h-3 w-3 fill-sand text-sand" /> {avgRating(p).toFixed(1)}
          </p>
        </div>
        <div className="text-right">
          <p className="font-semibold">{formatPrice(p.price)}</p>
          {p.oldPrice && <p className="text-xs text-muted-foreground line-through">{formatPrice(p.oldPrice)}</p>}
        </div>
      </div>
    </div>
  );
}
