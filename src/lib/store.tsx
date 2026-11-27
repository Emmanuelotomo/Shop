import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { products as seedProducts, rowsToProducts, type Product } from "@/lib/products";
import { cartTotals } from "@/lib/cart-math";

export interface CartItem {
  slug: string;
  color: string;
  size: number;
  qty: number;
}

export type OrderStatus = "En attente" | "En préparation" | "Expédiée" | "Livrée" | "Annulée";

export interface Order {
  id: string;
  date: string;
  items: CartItem[];
  total: number;
  status: OrderStatus;
  email: string;
}

export interface Contact {
  email: string;
  name: string;
  address: string;
  city: string;
  phone: string;
}

interface Store {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  products: Product[];
  getProduct: (slug: string) => Product | undefined;
  cart: CartItem[];
  wishlist: string[];
  orders: Order[];
  addToCart: (i: CartItem) => void;
  updateQty: (idx: number, qty: number) => void;
  removeItem: (idx: number) => void;
  clearCart: () => void;
  toggleWish: (slug: string) => void;
  placeOrder: (args: { promo: string | null; shipping: string; payment: string; contact: Contact }) => Promise<Order>;
  setLocalUserSession: (u: User | null) => void;
  refreshOrders: () => void;
  refreshCatalogue: () => void;
}

const Ctx = createContext<Store | null>(null);

function usePersisted<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setV(JSON.parse(raw));
    } catch (e) {
      console.warn("Storage read error:", e);
    }
    setLoaded(true);
  }, [key]);
  useEffect(() => {
    if (loaded) {
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch (e) {
        console.warn("Storage write error:", e);
      }
    }
  }, [key, v, loaded]);
  return [v, setV] as const;
}

async function fetchCatalogue(): Promise<Product[]> {
  try {
    const [p, s] = await Promise.all([
      supabase.from("products").select("*").order("popularity", { ascending: false }),
      supabase.from("product_stock").select("product_slug,size,qty"),
    ]);
    if (p.error || !p.data || p.data.length === 0) return seedProducts;
    if (s.error) return rowsToProducts(p.data, []);
    return rowsToProducts(p.data, s.data);
  } catch (e) {
    console.warn("Using fallback seed products:", e);
    return seedProducts;
  }
}

export async function fetchOrders(userId?: string): Promise<Order[]> {
  try {
    let q = supabase
      .from("orders")
      .select("id,created_at,total,status,email,order_items(product_slug,color,size,qty)")
      .order("created_at", { ascending: false });
    if (userId) q = q.eq("user_id", userId);
    const { data, error } = await q;
    if (error || !data) return [];
    return data.map((o) => ({
      id: o.id,
      date: o.created_at,
      total: o.total,
      status: o.status as OrderStatus,
      email: o.email,
      items: (o.order_items || []).map((i) => ({ slug: i.product_slug, color: i.color, size: i.size, qty: i.qty })),
    }));
  } catch {
    return [];
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [cart, setCart] = usePersisted<CartItem[]>("foulee-cart", []);
  const [localOrders, setLocalOrders] = usePersisted<Order[]>("foulee-local-orders", []);
  const [localUser, setLocalUser] = usePersisted<User | null>("foulee-local-user", null);
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setSupabaseUser(session?.user ?? null);
      setAuthReady(true);
      if (event === "SIGNED_OUT") {
        qc.removeQueries({ queryKey: ["me"] });
      }
    });
    supabase.auth
      .getSession()
      .then(
        ({ data }) => {
          setSupabaseUser(data.session?.user ?? null);
          setAuthReady(true);
        },
        () => setAuthReady(true)
      );
    return () => sub.subscription.unsubscribe();
  }, [qc]);

  const activeUser = supabaseUser ?? localUser;
  const uid = activeUser?.id;

  const catalogue = useQuery({ queryKey: ["catalogue"], queryFn: fetchCatalogue, placeholderData: seedProducts });
  const products = catalogue.data ?? seedProducts;

  const wishQ = useQuery({
    queryKey: ["me", uid, "wishlist"],
    enabled: !!supabaseUser && !!uid,
    queryFn: async () => {
      const { data, error } = await supabase.from("wishlist").select("product_slug");
      if (error) return [];
      return data.map((w) => w.product_slug);
    },
  });

  const ordersQ = useQuery({
    queryKey: ["me", uid, "orders"],
    enabled: !!supabaseUser && !!uid,
    queryFn: () => fetchOrders(uid),
  });

  const roleQ = useQuery({
    queryKey: ["me", uid, "admin"],
    enabled: !!supabaseUser && !!uid,
    queryFn: async () => {
      try {
        const { data } = await supabase.rpc("has_role", { _user_id: uid!, _role: "admin" });
        return !!data;
      } catch {
        return false;
      }
    },
  });

  // Guests keep a local wishlist; it is merged into the account on sign-in.
  const [localWish, setLocalWish] = usePersisted<string[]>("foulee-wish", []);
  useEffect(() => {
    if (!supabaseUser || !localWish.length) return;
    supabase
      .from("wishlist")
      .upsert(
        localWish.map((s) => ({ user_id: supabaseUser.id, product_slug: s })),
        { ignoreDuplicates: true }
      )
      .then(
        () => {
          setLocalWish([]);
          qc.invalidateQueries({ queryKey: ["me", supabaseUser.id, "wishlist"] });
        },
        () => {}
      );
  }, [supabaseUser, localWish, setLocalWish, qc]);

  const wishlist = supabaseUser ? wishQ.data ?? [] : localWish;

  const toggleWish = async (slug: string) => {
    if (!supabaseUser) {
      setLocalWish((w) => (w.includes(slug) ? w.filter((s) => s !== slug) : [...w, slug]));
      return;
    }
    const key = ["me", supabaseUser.id, "wishlist"];
    const had = wishlist.includes(slug);
    qc.setQueryData<string[]>(key, (w = []) => (had ? w.filter((s) => s !== slug) : [...w, slug]));
    try {
      const { error } = had
        ? await supabase.from("wishlist").delete().eq("user_id", supabaseUser.id).eq("product_slug", slug)
        : await supabase.from("wishlist").insert({ user_id: supabaseUser.id, product_slug: slug });
      if (error) qc.invalidateQueries({ queryKey: key });
    } catch {
      qc.invalidateQueries({ queryKey: key });
    }
  };

  const placeOrder: Store["placeOrder"] = async ({ promo, shipping, payment, contact }) => {
    let createdId: string | null = null;

    if (supabaseUser) {
      try {
        const { data: id, error } = await supabase.rpc("place_order", {
          p_items: cart.map((i) => ({ slug: i.slug, color: i.color, size: i.size, qty: i.qty })),
          p_promo: promo ?? "",
          p_shipping: shipping,
          p_payment: payment,
          p_contact: { ...contact },
        });
        if (!error && id) {
          createdId = id as string;
        }
      } catch (err) {
        console.warn("Supabase place_order fallback:", err);
      }
    }

    // Determine final order ID and calculate total
    const shippingPrice = shipping === "express" ? 3500 : shipping === "relais" ? 1000 : 2000;
    const totals = cartTotals(cart, promo, shippingPrice, products);
    const finalId = createdId ?? `FL-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

    const newOrder: Order = {
      id: finalId,
      date: new Date().toISOString(),
      items: [...cart],
      total: totals.total,
      status: "En attente",
      email: contact.email,
    };

    setLocalOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== finalId)]);
    setCart([]);
    qc.invalidateQueries({ queryKey: ["catalogue"] });
    if (uid) {
      qc.invalidateQueries({ queryKey: ["me", uid, "orders"] });
    }
    return newOrder;
  };

  // Combine orders (Supabase orders + locally placed orders without duplicates)
  const remoteOrders = ordersQ.data ?? [];
  const combinedOrdersMap = new Map<string, Order>();
  localOrders.forEach((o) => combinedOrdersMap.set(o.id, o));
  remoteOrders.forEach((o) => combinedOrdersMap.set(o.id, o));
  const allOrders = Array.from(combinedOrdersMap.values()).sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const value: Store = {
    user: activeUser,
    authReady,
    isAdmin: !!roleQ.data,
    products,
    getProduct: (slug) => products.find((p) => p.slug === slug),
    cart,
    wishlist,
    orders: allOrders,
    addToCart: (i) =>
      setCart((c) => {
        const idx = c.findIndex((x) => x.slug === i.slug && x.color === i.color && x.size === i.size);
        if (idx >= 0) return c.map((x, k) => (k === idx ? { ...x, qty: x.qty + i.qty } : x));
        return [...c, i];
      }),
    updateQty: (idx, qty) => setCart((c) => c.map((x, k) => (k === idx ? { ...x, qty: Math.max(1, qty) } : x))),
    removeItem: (idx) => setCart((c) => c.filter((_, k) => k !== idx)),
    clearCart: () => setCart([]),
    toggleWish: (slug) => {
      void toggleWish(slug);
    },
    placeOrder,
    setLocalUserSession: (u) => setLocalUser(u),
    refreshOrders: () => qc.invalidateQueries({ queryKey: ["me", uid, "orders"] }),
    refreshCatalogue: () => qc.invalidateQueries({ queryKey: ["catalogue"] }),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside provider");
  return s;
}

export async function signOut() {
  try {
    localStorage.removeItem("foulee-local-user");
  } catch {}
  try {
    await supabase.auth.signOut();
  } catch (e) {
    console.warn("SignOut Supabase warning:", e);
  }
}
