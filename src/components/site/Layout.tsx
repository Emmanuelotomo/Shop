import { Link, useNavigate } from "@tanstack/react-router";
import { Heart, Search, ShoppingBag, User, Truck, RotateCcw, ShieldCheck, Headphones, Menu, X } from "lucide-react";
import { useState } from "react";
import { useStore } from "@/lib/store";

export function Header() {
  const { cart, wishlist, products } = useStore();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const count = cart.reduce((a, i) => a + i.qty, 0);
  const suggestions = q.length > 1
    ? products.filter((p) => (p.name + p.brand + p.style).toLowerCase().includes(q.toLowerCase())).slice(0, 5)
    : [];
  const nav = [
    { to: "/boutique", label: "Homme", search: { genre: "Homme" } },
    { to: "/boutique", label: "Femme", search: { genre: "Femme" } },
    { to: "/boutique", label: "Enfant", search: { genre: "Enfant" } },
    { to: "/boutique", label: "Promotions", search: { promo: true } },
  ] as const;

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="bg-ink py-2 text-center text-xs text-ink-foreground font-medium">
        Livraison offerte dès 35 000 FCFA · Prix réduits · Code BIENVENUE10 : -10% immédiat
      </div>
      <div className="container-page flex h-16 items-center gap-6">
        <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X /> : <Menu />}
        </button>
        <Link to="/" className="font-display text-2xl font-extrabold tracking-tight">
          foulée<span className="text-primary">.</span>
        </Link>
        <nav className="hidden gap-6 text-sm font-medium md:flex">
          {nav.map((n) => (
            <Link key={n.label} to={n.to} search={n.search} className="hover:text-primary">{n.label}</Link>
          ))}
          <Link to="/guide-des-tailles" className="hover:text-primary">Guide des tailles</Link>
        </nav>
        <div className="relative ml-auto hidden max-w-xs flex-1 lg:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { navigate({ to: "/boutique", search: { q } }); setQ(""); } }}
            placeholder="Rechercher une chaussure…"
            className="h-10 w-full rounded-full border bg-card pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          {suggestions.length > 0 && (
            <div className="absolute mt-2 w-full overflow-hidden rounded-xl border bg-popover shadow-soft">
              {suggestions.map((p) => (
                <Link key={p.slug} to="/produit/$slug" params={{ slug: p.slug }} onClick={() => setQ("")}
                  className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-muted">
                  <img src={p.colors[0]!.image} alt="" className="h-9 w-9 rounded object-cover" />
                  <span>{p.name} <span className="text-muted-foreground">· {p.brand}</span></span>
                </Link>
              ))}
            </div>
          )}
        </div>
        <div className="ml-auto flex items-center gap-4 lg:ml-0">
          <Link to="/compte" aria-label="Mon compte"><User className="h-5 w-5" /></Link>
          <Link to="/compte" aria-label="Wishlist" className="relative">
            <Heart className="h-5 w-5" />
            {wishlist.length > 0 && <Badge n={wishlist.length} />}
          </Link>
          <Link to="/panier" aria-label="Panier" className="relative">
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && <Badge n={count} />}
          </Link>
        </div>
      </div>
      {open && (
        <nav className="container-page flex flex-col gap-3 pb-4 md:hidden">
          {nav.map((n) => (
            <Link key={n.label} to={n.to} search={n.search} onClick={() => setOpen(false)}>{n.label}</Link>
          ))}
          <Link to="/guide-des-tailles" onClick={() => setOpen(false)}>Guide des tailles</Link>
        </nav>
      )}
    </header>
  );
}

function Badge({ n }: { n: number }) {
  return (
    <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
      {n}
    </span>
  );
}

export function Reassurance() {
  const items = [
    { icon: Truck, t: "Livraison rapide", d: "Offerte dès 35 000 FCFA" },
    { icon: RotateCcw, t: "Retours 30 jours", d: "Échange gratuit de pointure" },
    { icon: ShieldCheck, t: "Paiement sécurisé", d: "Carte, Mobile Money, PayPal" },
    { icon: Headphones, t: "Service client", d: "7j/7 par chat et WhatsApp" },
  ];
  return (
    <section className="border-y bg-muted/60">
      <div className="container-page grid grid-cols-2 gap-6 py-8 md:grid-cols-4">
        {items.map(({ icon: I, t, d }) => (
          <div key={t} className="flex items-start gap-3">
            <I className="mt-0.5 h-6 w-6 text-primary" />
            <div><p className="font-semibold">{t}</p><p className="text-sm text-muted-foreground">{d}</p></div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="mt-24 bg-ink text-ink-foreground">
      <div className="container-page grid gap-10 py-14 md:grid-cols-4">
        <div>
          <p className="font-display text-3xl font-extrabold">foulée<span className="text-primary">.</span></p>
          <p className="mt-3 text-sm opacity-70">Des chaussures bien faites, pour chaque pas de la vie.</p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold">Boutique</p>
          <Link to="/boutique" search={{ genre: "Homme" }} className="block opacity-70 hover:opacity-100">Homme</Link>
          <Link to="/boutique" search={{ genre: "Femme" }} className="block opacity-70 hover:opacity-100">Femme</Link>
          <Link to="/boutique" search={{ genre: "Enfant" }} className="block opacity-70 hover:opacity-100">Enfant</Link>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold">Aide</p>
          <Link to="/guide-des-tailles" className="block opacity-70 hover:opacity-100">Guide des tailles</Link>
          <Link to="/compte" className="block opacity-70 hover:opacity-100">Suivi de commande</Link>
          <Link to="/admin" className="block opacity-70 hover:opacity-100">Espace administrateur</Link>
        </div>
        <div className="text-sm">
          <p className="font-semibold">Newsletter</p>
          <form className="mt-3 flex gap-2" onSubmit={(e) => e.preventDefault()}>
            <input placeholder="votre@email.com" className="h-10 flex-1 rounded-full bg-ink-foreground/10 px-4 outline-none" />
            <button className="rounded-full bg-primary px-4 font-semibold text-primary-foreground">OK</button>
          </form>
          <p className="mt-3 text-xs opacity-60">Données protégées conformément au RGPD.</p>
        </div>
      </div>
      <p className="border-t border-ink-foreground/10 py-5 text-center text-xs opacity-60">© 2026 Foulée · Tous droits réservés</p>
    </footer>
  );
}
