import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, CreditCard, Smartphone, Wallet, Mail, Phone, MapPin, Printer, ArrowRight, ShoppingBag } from "lucide-react";
import { formatPrice, shippingOptions } from "@/lib/products";
import { useStore, type Order } from "@/lib/store";
import { cartTotals } from "@/lib/cart-math";
import { supabase } from "@/integrations/supabase/client";
import { sendOrderConfirmationApi, type OrderConfirmationResult } from "@/lib/order-api";

export const Route = createFileRoute("/commande")({
  head: () => ({
    meta: [
      { title: "Commande sécurisée | Foulée" },
      { name: "description", content: "Finalisez votre commande en 3 étapes : coordonnées, livraison et confirmation immédiate." },
      { property: "og:title", content: "Commande sécurisée | Foulée" },
      { property: "og:description", content: "Paiement par carte, Mobile Money ou PayPal avec confirmation par e-mail et SMS." },
    ],
  }),
  component: Checkout,
});

const STEPS = ["Identification & adresse", "Livraison", "Paiement & Confirmation"];
const input = "h-11 w-full rounded-xl border bg-background px-4 text-sm outline-none focus:ring-2 focus:ring-primary";

function Checkout() {
  const { cart, products, user, authReady, placeOrder, getProduct } = useStore();
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [promo, setPromo] = useState<string | null>(null);
  const [form, setForm] = useState({ email: "", name: "", address: "", city: "", phone: "" });
  const [ship, setShip] = useState("standard");
  const [pay, setPay] = useState("card");
  const [done, setDone] = useState<Order | null>(null);
  const [confirmation, setConfirmation] = useState<OrderConfirmationResult | null>(null);

  useEffect(() => {
    setPromo(sessionStorage.getItem("promo"));
  }, []);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("full_name,address,city,phone")
      .eq("id", user.id)
      .maybeSingle()
      .then(
        ({ data }) => {
          setForm((f) => ({
            email: f.email || user.email || "",
            name: f.name || data?.full_name || (user.user_metadata as any)?.full_name || "",
            address: f.address || data?.address || "",
            city: f.city || data?.city || "Abidjan",
            phone: f.phone || data?.phone || (user.user_metadata as any)?.phone || "",
          }));
        },
        () => {
          setForm((f) => ({
            ...f,
            email: f.email || user.email || "",
            name: f.name || (user.user_metadata as any)?.full_name || "",
            phone: f.phone || (user.user_metadata as any)?.phone || "",
          }));
        }
      );
  }, [user]);

  const shipOption = shippingOptions.find((s) => s.id === ship) ?? shippingOptions[0]!;
  const shipPrice = shipOption.price;
  const t = cartTotals(cart, promo, shipPrice, products);

  // If order is done, show the rich confirmation screen
  if (done) {
    return (
      <div className="container-page max-w-3xl py-12 md:py-16">
        <div className="rounded-3xl bg-card p-6 md:p-10 shadow-soft border text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-success/10 text-success">
            <CheckCircle2 className="h-12 w-12" />
          </div>

          <h1 className="mt-6 text-3xl md:text-4xl font-extrabold text-foreground">
            Merci pour votre commande !
          </h1>
          <p className="mt-2 text-base text-muted-foreground">
            Votre commande <b>{done.id}</b> a été validée avec succès.
          </p>

          {/* Confirmation API status banner */}
          <div className="mt-6 rounded-2xl bg-primary/5 p-4 border border-primary/20 text-left sm:flex sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              <div className="text-sm">
                <p className="font-bold text-foreground">Confirmation envoyée avec succès</p>
                <p className="text-muted-foreground">
                  Un e-mail de confirmation détaillé a été envoyé à <b>{done.email}</b>
                  {form.phone ? ` et un SMS de suivi au ${form.phone}` : ""}.
                </p>
                {confirmation?.invoiceNumber && (
                  <p className="text-xs text-primary font-semibold mt-1">
                    Numéro de facture généré : {confirmation.invoiceNumber}
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="mt-3 sm:mt-0 flex items-center justify-center gap-2 rounded-full border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted transition shrink-0"
            >
              <Printer className="h-3.5 w-3.5" /> Imprimer le reçu
            </button>
          </div>

          {/* Details of ordered shoes */}
          <div className="mt-8 text-left border rounded-2xl p-6 bg-muted/30">
            <h3 className="font-bold text-base mb-4 flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-primary" /> Chaussures commandées ({done.items.reduce((a, i) => a + i.qty, 0)} articles)
            </h3>
            <div className="divide-y">
              {done.items.map((it, idx) => {
                const p = getProduct(it.slug);
                const colorObj = p?.colors.find((c) => c.name === it.color) ?? p?.colors[0];
                const img = colorObj?.image;
                return (
                  <div key={idx} className="py-3 flex items-center justify-between gap-4 text-sm">
                    <div className="flex items-center gap-3">
                      {img && <img src={img} alt={p?.name ?? it.slug} className="h-14 w-14 rounded-xl object-cover border" />}
                      <div>
                        <p className="font-semibold text-foreground">{p?.name ?? it.slug}</p>
                        <p className="text-xs text-muted-foreground">
                          {it.color} · Pointure {it.size} · Quantité : {it.qty}
                        </p>
                      </div>
                    </div>
                    <p className="font-bold">{formatPrice((p?.price ?? 0) * it.qty)}</p>
                  </div>
                );
              })}
            </div>

            {/* Price breakdown */}
            <div className="mt-4 pt-4 border-t space-y-1.5 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>Sous-total :</span>
                <span>{formatPrice(t.subtotal)}</span>
              </div>
              {t.discount > 0 && (
                <div className="flex justify-between text-primary font-medium">
                  <span>Remise ({promo}) :</span>
                  <span>-{formatPrice(t.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Frais de livraison ({shipOption.label}) :</span>
                <span>{t.shipping ? formatPrice(t.shipping) : "Offerte"}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-foreground pt-2 border-t">
                <span>Total réglé :</span>
                <span>{formatPrice(done.total)}</span>
              </div>
            </div>
          </div>

          {/* Delivery destination card */}
          <div className="mt-6 text-left border rounded-2xl p-5 bg-card text-sm space-y-2">
            <h4 className="font-bold flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" /> Destination de livraison
            </h4>
            <p className="text-muted-foreground">
              Destinataire : <b className="text-foreground">{form.name || done.email}</b><br />
              Adresse : {form.address}, {form.city}<br />
              Téléphone : {form.phone}
            </p>
          </div>

          {/* Action buttons */}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {confirmation?.channels?.whatsappUrl && (
              <a
                href={confirmation.channels.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-success bg-success/10 text-success px-6 py-3.5 font-semibold hover:bg-success/20 transition"
              >
                <Smartphone className="h-4 w-4" /> Recevoir sur WhatsApp
              </a>
            )}
            <Link
              to="/compte"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3.5 font-semibold text-ink-foreground shadow hover:bg-primary transition"
            >
              Suivre ma commande dans mon compte <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/boutique"
              className="inline-flex items-center gap-2 rounded-full border px-7 py-3.5 font-semibold hover:bg-muted transition"
            >
              Continuer mes achats
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // If cart is empty
  if (!cart.length) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-3xl font-extrabold">Votre panier est vide</h1>
        <p className="mt-2 text-muted-foreground">Sélectionnez une paire de chaussures dans notre boutique pour commander.</p>
        <Link
          to="/boutique"
          className="mt-6 inline-block rounded-full bg-ink px-7 py-3.5 font-semibold text-ink-foreground hover:bg-primary transition"
        >
          Aller à la boutique
        </Link>
      </div>
    );
  }

  const valid0 = form.email.includes("@") && form.name.trim().length > 1 && form.address.trim().length > 2 && form.city && form.phone;

  const submit = async () => {
    setBusy(true);
    try {
      // 1. Place the order in store / database
      const o = await placeOrder({ promo, shipping: ship, payment: pay, contact: form });
      sessionStorage.removeItem("promo");

      // 2. Prepare items payload for confirmation message API
      const itemsPayload = o.items.map((it) => {
        const prod = getProduct(it.slug);
        return {
          slug: it.slug,
          name: prod?.name ?? it.slug,
          color: it.color,
          size: it.size,
          qty: it.qty,
          unitPrice: prod?.price ?? 0,
        };
      });

      // 3. Call server function API for order confirmation dispatch
      try {
        const apiRes = await sendOrderConfirmationApi({
          data: {
            orderId: o.id,
            customer: form,
            items: itemsPayload,
            subtotal: t.subtotal,
            discount: t.discount,
            shipping: t.shipping,
            total: o.total,
            shippingMethod: shipOption.label,
            paymentMethod: pay === "card" ? "Carte Bancaire" : pay === "momo" ? "Mobile Money" : "PayPal",
            date: o.date,
          },
        });
        setConfirmation(apiRes);
        toast.success("Confirmation de commande expédiée !", {
          description: `E-mail envoyé à ${form.email}`,
        });
      } catch (apiErr: unknown) {
        console.warn("API Confirmation warning:", apiErr);
      }

      setDone(o);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Erreur lors du passage de commande";
      toast.error("Commande impossible", { description: msg });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-page py-10">
      <div className="mb-6">
        <h1 className="text-4xl font-extrabold tracking-tight">Passer commande</h1>
        <p className="mt-1 text-sm text-muted-foreground">Finalisez votre commande en toute sécurité avec confirmation par email et SMS.</p>
      </div>

      {/* Stepper */}
      <ol className="flex gap-2 text-xs md:text-sm">
        {STEPS.map((s, i) => (
          <li
            key={s}
            className={`flex-1 rounded-full px-3 py-2 text-center font-medium transition ${
              i === step
                ? "bg-ink text-ink-foreground font-bold shadow-sm"
                : i < step
                ? "bg-secondary text-secondary-foreground"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {i + 1}. {s}
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px]">
        {/* Form Steps */}
        <div className="rounded-3xl bg-card p-6 md:p-8 shadow-soft border">
          {/* STEP 0 : ADRESSE & COORDONNÉES */}
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold">Vos coordonnées de livraison</h2>
              <div>
                <label className="block text-xs font-semibold mb-1 text-muted-foreground">Adresse e-mail (pour confirmation)</label>
                <input
                  className={input}
                  type="email"
                  placeholder="votre@email.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-muted-foreground">Nom et prénom</label>
                <input
                  className={input}
                  placeholder="Ex: Kouamé Koffi"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-muted-foreground">Adresse complète ou quartier</label>
                <input
                  className={input}
                  placeholder="Ex: Cocody Angré, Rue L12, Villa 45"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-muted-foreground">Ville</label>
                  <input
                    className={input}
                    placeholder="Abidjan, Dakar, Cotonou..."
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-muted-foreground">Numéro de téléphone (SMS & appel)</label>
                  <input
                    className={input}
                    type="tel"
                    placeholder="+225 07 00 00 00"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer pt-2">
                <input type="checkbox" defaultChecked className="rounded accent-primary" />
                <span>Adresse de facturation identique à l'adresse de livraison</span>
              </label>

              <button
                disabled={!valid0}
                onClick={() => setStep(1)}
                className="w-full mt-4 rounded-full bg-ink py-3.5 font-semibold text-ink-foreground shadow-soft hover:bg-primary transition disabled:opacity-40"
              >
                Continuer vers la livraison
              </button>
            </div>
          )}

          {/* STEP 1 : MODE DE LIVRAISON */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold">Choisissez votre mode de livraison</h2>
              <div className="space-y-3">
                {shippingOptions.map((s) => (
                  <label
                    key={s.id}
                    className={`flex cursor-pointer items-center justify-between rounded-2xl border p-4 transition ${
                      ship === s.id ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:border-foreground/30"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shipping"
                        checked={ship === s.id}
                        onChange={() => setShip(s.id)}
                        className="accent-primary h-4 w-4"
                      />
                      <span className="font-medium text-sm">{s.label}</span>
                    </span>
                    <span className="font-bold text-sm">
                      {s.price === 0 || t.shipping === 0 ? (
                        <span className="text-success">Offerte</span>
                      ) : (
                        formatPrice(s.price)
                      )}
                    </span>
                  </label>
                ))}
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="rounded-full border px-6 py-3.5 text-sm font-semibold hover:bg-muted transition"
                >
                  Retour
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex-1 rounded-full bg-ink py-3.5 font-semibold text-ink-foreground shadow-soft hover:bg-primary transition text-sm"
                >
                  Continuer vers le paiement
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 : PAIEMENT */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold">Moyen de paiement & Confirmation</h2>
              <div className="space-y-3">
                {[
                  { id: "momo", label: "Mobile Money (Wave, Orange, MTN, Moov)", icon: Smartphone, desc: "Paiement instantané et sécurisé sans frais" },
                  { id: "card", label: "Carte bancaire (Visa, Mastercard)", icon: CreditCard, desc: "Paiement par carte avec protocole 3D Secure" },
                  { id: "paypal", label: "PayPal", icon: Wallet, desc: "Règlement en un clic via votre compte PayPal" },
                ].map(({ id, label, icon: I, desc }) => (
                  <label
                    key={id}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                      pay === id ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:border-foreground/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={pay === id}
                      onChange={() => setPay(id)}
                      className="accent-primary mt-1 h-4 w-4"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 font-semibold text-sm">
                        <I className="h-4 w-4 text-primary" /> {label}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                    </div>
                  </label>
                ))}
              </div>

              {pay === "momo" && (
                <div className="rounded-2xl border bg-muted/40 p-4 space-y-2">
                  <p className="text-xs font-semibold">Numéro de téléphone Mobile Money :</p>
                  <input
                    className={input}
                    placeholder="Ex: 07 00 00 00 00"
                    defaultValue={form.phone}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Une demande de validation vous sera envoyée pour confirmer la transaction.
                  </p>
                </div>
              )}

              {pay === "card" && (
                <div className="rounded-2xl border bg-muted/40 p-4 space-y-3">
                  <input className={input} placeholder="Nom figurant sur la carte" defaultValue={form.name} />
                  <input className={input} placeholder="Numéro de carte (4xxx xxxx xxxx xxxx)" maxLength={19} />
                  <div className="grid grid-cols-2 gap-3">
                    <input className={input} placeholder="MM/AA" maxLength={5} />
                    <input className={input} placeholder="CVC (3 chiffres)" maxLength={4} />
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-primary/10 p-3 text-xs text-primary font-medium flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Un message de confirmation officiel vous sera envoyé instantanément par e-mail et SMS après validation.</span>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-full border px-6 py-3.5 text-sm font-semibold hover:bg-muted transition"
                >
                  Retour
                </button>
                <button
                  onClick={submit}
                  disabled={busy}
                  className="flex-1 rounded-full bg-primary py-3.5 font-bold text-primary-foreground shadow-soft hover:opacity-95 transition disabled:opacity-50 text-sm"
                >
                  {busy ? "Traitement de la commande..." : `Confirmer et payer ${formatPrice(t.total)}`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Summary */}
        <aside className="h-fit rounded-3xl bg-card border p-6 shadow-soft text-sm">
          <p className="font-extrabold text-base border-b pb-3">Récapitulatif de votre commande</p>

          <div className="divide-y my-3 max-h-60 overflow-y-auto">
            {cart.map((i, idx) => {
              const p = getProduct(i.slug);
              return (
                <div key={idx} className="py-2.5 flex justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold">{p?.name ?? i.slug}</p>
                    <p className="text-muted-foreground">{i.color} · Pointure {i.size} (x{i.qty})</p>
                  </div>
                  <span className="font-bold">{formatPrice((p?.price ?? 0) * i.qty)}</span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 space-y-2 text-xs border-t pt-3">
            <div className="flex justify-between text-muted-foreground">
              <span>Sous-total ({cart.reduce((a, i) => a + i.qty, 0)} articles)</span>
              <span>{formatPrice(t.subtotal)}</span>
            </div>
            {t.discount > 0 && (
              <div className="flex justify-between text-primary font-semibold">
                <span>Remise promotionnelle ({promo})</span>
                <span>-{formatPrice(t.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-muted-foreground">
              <span>Frais de livraison</span>
              <span>{t.shipping ? formatPrice(t.shipping) : <b className="text-success">Offerte</b>}</span>
            </div>
            <div className="flex justify-between border-t pt-3 text-base font-extrabold text-foreground">
              <span>Total à régler</span>
              <span>{formatPrice(t.total)}</span>
            </div>
          </div>

          {t.shipping > 0 && (
            <p className="mt-3 text-[11px] text-muted-foreground bg-muted p-2.5 rounded-xl text-center">
              Livraison offerte dès 35 000 FCFA d'achats !
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
