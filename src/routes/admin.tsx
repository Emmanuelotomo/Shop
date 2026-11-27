import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Fragment, useState } from "react";
import { AlertTriangle, Download, FileText, Upload } from "lucide-react";
import { toast } from "sonner";
import { formatPrice } from "@/lib/products";
import { fetchOrders, useStore, type Order } from "@/lib/store";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Back-office | Foulée" },
      { name: "description", content: "Gestion du catalogue, des stocks, des commandes et statistiques." },
      { property: "og:title", content: "Back-office Foulée" },
      { property: "og:description", content: "Administration de la boutique." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

const TABS = ["Statistiques", "Catalogue & stocks", "Commandes", "Livraison & paiements"] as const;
const STATUSES: Order["status"][] = ["En attente", "En préparation", "Expédiée", "Livrée", "Annulée"];

function Admin() {
  const { products, user, authReady, isAdmin, refreshCatalogue } = useStore();
  const qc = useQueryClient();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Statistiques");
  const [editing, setEditing] = useState<string | null>(null);
  const ordersQ = useQuery({ queryKey: ["me", user?.id, "admin-orders"], enabled: isAdmin, queryFn: () => fetchOrders() });
  const all = ordersQ.data ?? [];

  const setStatus = async (id: string, status: Order["status"]) => {
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) { toast.error("Mise à jour impossible"); return; }
    toast.success(`Statut mis à jour : ${status}`);
    qc.invalidateQueries({ queryKey: ["me", user?.id, "admin-orders"] });
  };
  const setStock = async (slug: string, size: number, qty: number) => {
    const { error } = await supabase.from("product_stock").update({ qty: Math.max(0, qty) }).eq("product_slug", slug).eq("size", size);
    if (error) toast.error("Stock non enregistré"); else refreshCatalogue();
  };

  if (!authReady) return <div className="container-page py-24 text-center text-muted-foreground">Chargement…</div>;
  if (!user || !isAdmin)
    return (
      <div className="container-page max-w-md py-24 text-center">
        <h1 className="text-3xl font-bold">Accès réservé</h1>
        <p className="mt-3 text-muted-foreground">Le back-office est réservé aux administrateurs de la boutique.</p>
        {!user && <Link to="/connexion" search={{ redirect: "/admin" }} className="mt-6 inline-block rounded-full bg-ink px-7 py-3.5 font-semibold text-ink-foreground">Se connecter</Link>}
      </div>
    );
  const revenue = all.reduce((a, o) => a + o.total, 0);
  const lowStock = products.flatMap((p) => Object.entries(p.stock).filter(([, q]) => q > 0 && q <= 1).map(([s]) => `${p.name} — ${s}`));
  const card = "rounded-3xl bg-card p-6 shadow-soft";
  const sales = [42, 58, 35, 70, 64, 88, 76];

  const exportCsv = () => {
    const rows = [["ref", "nom", "marque", "prix", "stock_total"], ...products.map((p) => [p.ref, p.name, p.brand, p.price, Object.values(p.stock).reduce((a, b) => a + b, 0)])];
    const blob = new Blob([rows.map((r) => r.join(";")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "catalogue.csv"; a.click();
  };

  return (
    <div className="container-page py-10">
      <h1 className="text-4xl font-extrabold">Back-office</h1>
      <p className="mt-1 text-sm text-muted-foreground">Commandes et stocks en temps réel.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-2 text-sm ${tab === t ? "bg-ink text-ink-foreground" : "bg-muted"}`}>{t}</button>)}
      </div>

      <div className="mt-8">
        {tab === "Statistiques" && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[["Chiffre d'affaires", formatPrice(revenue)], ["Panier moyen", formatPrice(all.length ? Math.round(revenue / all.length) : 0)], ["Taux de conversion", "2,8 %"], ["Paniers abandonnés", "64"]].map(([l, v]) => (
                <div key={l} className={card}><p className="text-sm text-muted-foreground">{l}</p><p className="mt-2 font-display text-2xl font-bold">{v}</p></div>
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <div className={card}>
                <p className="font-semibold">Ventes des 7 derniers jours</p>
                <div className="mt-6 flex h-40 items-end gap-3">
                  {sales.map((v, i) => <div key={i} className="flex-1 rounded-t-lg bg-primary" style={{ height: `${v}%` }} />)}
                </div>
              </div>
              <div className={card}>
                <p className="font-semibold">Produits les plus vendus</p>
                {[...products].sort((a, b) => b.popularity - a.popularity).slice(0, 5).map((p, i) => (
                  <div key={p.slug} className="mt-3 flex justify-between text-sm"><span>{i + 1}. {p.name}</span><span className="text-muted-foreground">{p.popularity} ventes</span></div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "Catalogue & stocks" && (
          <div className="space-y-6">
            {lowStock.length > 0 && (
              <div className="flex gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-4 text-sm">
                <AlertTriangle className="h-5 w-5 shrink-0 text-primary" />
                <div><p className="font-semibold">Alerte stock critique ({lowStock.length})</p><p className="text-muted-foreground">{lowStock.slice(0, 6).join(" · ")}</p></div>
              </div>
            )}
            <div className="flex gap-2">
              <button onClick={() => toast.info("Import CSV : sélection de fichier à venir")} className="flex items-center gap-2 rounded-full border px-4 py-2 text-sm"><Upload className="h-4 w-4" />Importer CSV</button>
              <button onClick={exportCsv} className="flex items-center gap-2 rounded-full border px-4 py-2 text-sm"><Download className="h-4 w-4" />Exporter CSV</button>
            </div>
            <div className={`${card} overflow-x-auto`}>
              <table className="w-full text-sm">
                <thead><tr className="border-b text-left"><th className="py-2">Produit</th><th>Réf.</th><th>Prix</th><th>Déclinaisons</th><th>Stock total</th><th></th></tr></thead>
                <tbody>
                  {products.map((p) => {
                    const total = Object.values(p.stock).reduce((a, b) => a + b, 0);
                    return (
                      <Fragment key={p.slug}><tr className="border-b last:border-0">
                        <td className="py-3 font-semibold">{p.name}</td><td>{p.ref}</td><td>{formatPrice(p.price)}</td>
                        <td>{p.colors.length} couleur(s) × {Object.keys(p.stock).length} pointures</td>
                        <td className={total < 15 ? "font-semibold text-primary" : ""}>{total}</td>
                        <td><button onClick={() => setEditing(editing === p.slug ? null : p.slug)} className="text-primary">{editing === p.slug ? "Fermer" : "Stocks"}</button></td>
                      </tr>
                      {editing === p.slug && (
                        <tr key={p.slug + "-edit"}><td colSpan={6} className="pb-4">
                          <div className="flex flex-wrap gap-2">
                            {Object.entries(p.stock).map(([s, q]) => (
                              <label key={s} className="flex items-center gap-1 rounded-xl border px-2 py-1 text-xs">
                                {s}
                                <input type="number" min={0} defaultValue={q} className="w-14 rounded border bg-background px-1"
                                  onBlur={(e) => { const v = Number(e.target.value); if (v !== q) void setStock(p.slug, Number(s), v); }} />
                              </label>
                            ))}
                          </div>
                        </td></tr>
                      )}</Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "Commandes" && (
          <div className={`${card} overflow-x-auto`}>
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left"><th className="py-2">N°</th><th>Client</th><th>Date</th><th>Total</th><th>Statut</th><th>Documents</th></tr></thead>
              <tbody>
                {all.map((o) => (
                  <tr key={o.id} className="border-b last:border-0">
                    <td className="py-3 font-semibold">{o.id}</td><td>{o.email}</td><td>{new Date(o.date).toLocaleDateString("fr-FR")}</td><td>{formatPrice(o.total)}</td>
                    <td>
                      <select value={o.status} onChange={(e) => void setStatus(o.id, e.target.value as Order["status"])}
                        className="rounded-full border bg-background px-3 py-1">
                        {STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td><button onClick={() => window.print()} className="flex items-center gap-1 text-primary"><FileText className="h-4 w-4" />Facture</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "Livraison & paiements" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className={card}>
              <p className="font-semibold">Grille tarifaire de livraison</p>
              {[["Abidjan / Dakar / Lagos", "2 500 FCFA"], ["Autres villes", "4 000 FCFA"], ["International", "15 000 FCFA"], ["Commande ≥ 50 000 FCFA", "Offerte"]].map(([z, p]) => (
                <div key={z} className="mt-3 flex justify-between border-b pb-2 text-sm"><span>{z}</span><span className="font-semibold">{p}</span></div>
              ))}
            </div>
            <div className={card}>
              <p className="font-semibold">Moyens de paiement</p>
              {["Carte bancaire", "Mobile Money", "PayPal", "Paiement à la livraison"].map((m, i) => (
                <label key={m} className="mt-3 flex items-center justify-between text-sm"><span>{m}</span><input type="checkbox" defaultChecked={i < 3} /></label>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
