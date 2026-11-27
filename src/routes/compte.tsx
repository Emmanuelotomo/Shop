import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { formatPrice } from "@/lib/products";
import { signOut, useStore } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { ProductCard } from "@/components/site/ProductCard";

export const Route = createFileRoute("/compte")({
  head: () => ({
    meta: [
      { title: "Mon compte | Foulée" },
      { name: "description", content: "Commandes, suivi, adresses, retours, wishlist et préférences." },
      { property: "og:title", content: "Mon compte | Foulée" },
      { property: "og:description", content: "Votre espace client Foulée." },
    ],
  }),
  component: Account,
});

const TABS = ["Tableau de bord", "Commandes", "Wishlist", "Adresses", "Retours", "Préférences"] as const;
const STATUS_STEPS = ["En attente", "En préparation", "Expédiée", "Livrée"];
const field = "h-11 w-full rounded-xl border bg-background px-4 text-sm";

function Account() {
  const { orders, wishlist, products, user, authReady, isAdmin } = useStore();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Tableau de bord");
  const wished = products.filter((p) => wishlist.includes(p.slug));
  const card = "rounded-3xl bg-card p-6 shadow-soft";

  const profileQ = useQuery({
    queryKey: ["me", user?.id, "profile"], enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const [profile, setProfile] = useState({ full_name: "", phone: "", address: "", city: "", newsletter: true, sms_offers: false });
  useEffect(() => {
    const d = profileQ.data;
    if (d) {
      setProfile({
        full_name: d.full_name ?? (user?.user_metadata as any)?.full_name ?? "",
        phone: d.phone ?? (user?.user_metadata as any)?.phone ?? "",
        address: d.address ?? "",
        city: d.city ?? "",
        newsletter: d.newsletter ?? true,
        sms_offers: d.sms_offers ?? false,
      });
    } else if (user) {
      setProfile((p) => ({
        ...p,
        full_name: p.full_name || (user?.user_metadata as any)?.full_name || "",
        phone: p.phone || (user?.user_metadata as any)?.phone || "",
      }));
    }
  }, [profileQ.data, user]);

  const saveProfile = async (patch: Partial<typeof profile>) => {
    const next = { ...profile, ...patch };
    setProfile(next);
    const { error } = await supabase.from("profiles").upsert({ id: user!.id, ...next, updated_at: new Date().toISOString() });
    if (error) toast.error("Enregistrement impossible"); else { toast.success("Enregistré"); qc.invalidateQueries({ queryKey: ["me", user!.id, "profile"] }); }
  };

  const logout = async () => {
    await qc.cancelQueries();
    qc.removeQueries({ queryKey: ["me"] });
    await signOut();
    navigate({ to: "/connexion", replace: true });
  };

  if (!authReady) return <div className="container-page py-24 text-center text-muted-foreground">Chargement…</div>;
  if (!user)
    return (
      <div className="container-page max-w-md py-24 text-center">
        <h1 className="text-3xl font-bold">Mon compte</h1>
        <p className="mt-3 text-muted-foreground">Connectez-vous pour voir vos commandes, votre wishlist et vos adresses.</p>
        <Link to="/connexion" search={{ redirect: "/compte" }} className="mt-6 inline-block rounded-full bg-ink px-7 py-3.5 font-semibold text-ink-foreground">Se connecter</Link>
      </div>
    );

  return (
    <div className="container-page py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold">Mon compte</h1>
          <p className="mt-1 text-sm text-muted-foreground">{profile.full_name || user.email}</p>
        </div>
        <div className="flex gap-2">
          {isAdmin && <Link to="/admin" className="rounded-full border px-4 py-2 text-sm">Back-office</Link>}
          <button onClick={logout} className="rounded-full border px-4 py-2 text-sm">Se déconnecter</button>
        </div>
      </div>
      <div className="mt-8 grid gap-8 md:grid-cols-[220px_1fr]">
        <nav className="flex gap-2 overflow-x-auto md:flex-col">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`whitespace-nowrap rounded-full px-4 py-2 text-left text-sm ${tab === t ? "bg-ink text-ink-foreground" : "hover:bg-muted"}`}>{t}</button>
          ))}
        </nav>
        <div>
          {tab === "Tableau de bord" && (
            <div className="grid gap-4 sm:grid-cols-3">
              {[["Commandes", orders.length], ["Wishlist", wishlist.length], ["Points fidélité", orders.length * 120]].map(([l, v]) => (
                <div key={l} className={card}><p className="text-sm text-muted-foreground">{l}</p><p className="mt-2 font-display text-4xl font-bold">{v}</p></div>
              ))}
            </div>
          )}
          {tab === "Commandes" && (
            <div className="space-y-4">
              {!orders.length && <p className="text-muted-foreground">Aucune commande. <Link to="/boutique" className="text-primary">Commencer mes achats</Link></p>}
              {orders.map((o) => (
                <div key={o.id} className={card}>
                  <div className="flex justify-between"><p className="font-semibold">{o.id}</p><p className="font-semibold">{formatPrice(o.total)}</p></div>
                  <p className="text-sm text-muted-foreground">{new Date(o.date).toLocaleDateString("fr-FR")} · {o.items.reduce((a, i) => a + i.qty, 0)} article(s){o.status === "Annulée" ? " · Annulée" : ""}</p>
                  <div className="mt-4 flex gap-1">
                    {STATUS_STEPS.map((s, i) => (
                      <div key={s} className="flex-1">
                        <div className={`h-1.5 rounded-full ${i <= STATUS_STEPS.indexOf(o.status) ? "bg-primary" : "bg-muted"}`} />
                        <p className="mt-1 text-xs text-muted-foreground">{s}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {tab === "Wishlist" && (
            wished.length ? <div className="grid grid-cols-2 gap-5 lg:grid-cols-3">{wished.map((p) => <ProductCard key={p.slug} p={p} />)}</div>
              : <p className="text-muted-foreground">Votre wishlist est vide.</p>
          )}
          {tab === "Adresses" && (
            <form className={`${card} space-y-3`} onSubmit={(e) => { e.preventDefault(); void saveProfile({}); }}>
              <p className="font-semibold">Coordonnées et adresse de livraison</p>
              <input className={field} placeholder="Nom complet" value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} />
              <input className={field} placeholder="Téléphone" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              <input className={field} placeholder="Adresse" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
              <input className={field} placeholder="Ville" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} />
              <button className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ink-foreground">Enregistrer</button>
            </form>
          )}
          {tab === "Retours" && (
            <form className={`${card} space-y-3`} onSubmit={(e) => { e.preventDefault(); toast.success("Demande de retour envoyée"); }}>
              <p className="font-semibold">Demande de retour / échange</p>
              <select className={field}>
                {orders.length ? orders.map((o) => <option key={o.id}>{o.id}</option>) : <option>Aucune commande</option>}
              </select>
              <select className={field}>
                <option>Échange de pointure</option><option>Remboursement</option><option>Avoir</option>
              </select>
              <textarea className="w-full rounded-xl border bg-background p-4 text-sm" rows={3} placeholder="Motif" />
              <button className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ink-foreground">Envoyer</button>
            </form>
          )}
          {tab === "Préférences" && (
            <div className={`${card} space-y-3 text-sm`}>
              <label className="flex items-center gap-2"><input type="checkbox" checked={profile.newsletter} onChange={(e) => void saveProfile({ newsletter: e.target.checked })} /> Recevoir la newsletter</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={profile.sms_offers} onChange={(e) => void saveProfile({ sms_offers: e.target.checked })} /> Offres par SMS / WhatsApp</label>
              <p className="text-xs text-muted-foreground">Vous pouvez demander l'export ou la suppression de vos données à tout moment (RGPD).</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
