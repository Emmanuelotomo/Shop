import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { FREE_SHIPPING_THRESHOLD, PROMO_CODES, formatPrice } from "@/lib/products";
import { useStore } from "@/lib/store";
import { cartTotals } from "@/lib/cart-math";

export const Route = createFileRoute("/panier")({
  head: () => ({
    meta: [
      { title: "Mon panier | Foulée" },
      { name: "description", content: "Récapitulatif de votre panier, code promo et frais de port." },
      { property: "og:title", content: "Mon panier | Foulée" },
      { property: "og:description", content: "Votre sélection de chaussures Foulée." },
    ],
  }),
  component: Cart,
});

function Cart() {
  const { cart, updateQty, removeItem, getProduct, products } = useStore();
  const [code, setCode] = useState("");
  const [promo, setPromo] = useState<string | null>(null);
  const t = cartTotals(cart, promo, 2000, products);

  const apply = () => {
    if (PROMO_CODES[code.toUpperCase()]) { setPromo(code.toUpperCase()); toast.success("Code appliqué"); sessionStorage.setItem("promo", code.toUpperCase()); }
    else toast.error("Code invalide");
  };

  if (!cart.length)
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-4xl font-extrabold">Votre panier est vide</h1>
        <Link to="/boutique" className="mt-6 inline-block rounded-full bg-ink px-7 py-3.5 font-semibold text-ink-foreground">Continuer mes achats</Link>
      </div>
    );

  return (
    <div className="container-page py-10">
      <h1 className="text-4xl font-extrabold">Mon panier</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="divide-y">
          {cart.map((i, idx) => {
            const p = getProduct(i.slug) ?? products[0];
            if (!p) return null;
            const img = p.colors.find((c) => c.name === i.color)?.image ?? p.colors[0]?.image;
            return (
              <div key={idx} className="flex gap-4 py-5">
                <img src={img} alt={p.name} className="h-28 w-28 rounded-xl object-cover" />
                <div className="flex-1">
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-sm text-muted-foreground">{i.color} · Pointure {i.size}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex items-center rounded-full border">
                      <button className="p-2" onClick={() => updateQty(idx, i.qty - 1)} aria-label="Moins"><Minus className="h-3 w-3" /></button>
                      <span className="w-6 text-center text-sm">{i.qty}</span>
                      <button className="p-2" onClick={() => updateQty(idx, i.qty + 1)} aria-label="Plus"><Plus className="h-3 w-3" /></button>
                    </div>
                    <button onClick={() => removeItem(idx)} aria-label="Supprimer" className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                <p className="font-semibold">{formatPrice(p.price * i.qty)}</p>
              </div>
            );
          })}
        </div>
        <aside className="h-fit rounded-3xl bg-card p-6 shadow-soft">
          <div className="flex gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code promo" className="h-11 flex-1 rounded-full border bg-background px-4 text-sm" />
            <button onClick={apply} className="rounded-full border border-ink px-4 text-sm font-semibold">Appliquer</button>
          </div>
          <dl className="mt-6 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Sous-total</dt><dd>{formatPrice(t.subtotal)}</dd></div>
            {t.discount > 0 && <div className="flex justify-between text-primary"><dt>Remise ({promo})</dt><dd>-{formatPrice(t.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Livraison estimée</dt><dd>{t.shipping ? formatPrice(t.shipping) : "Offerte"}</dd></div>
            <div className="flex justify-between border-t pt-3 text-lg font-bold"><dt>Total</dt><dd>{formatPrice(t.total)}</dd></div>
          </dl>
          {t.shipping > 0 && <p className="mt-3 text-xs text-muted-foreground">Plus que {formatPrice(FREE_SHIPPING_THRESHOLD - t.subtotal + t.discount)} pour la livraison offerte.</p>}
          <Link to="/commande" className="mt-6 block rounded-full bg-ink py-4 text-center font-semibold text-ink-foreground hover:bg-primary">Passer commande</Link>
        </aside>
      </div>
    </div>
  );
}
