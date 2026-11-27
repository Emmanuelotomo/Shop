import { FREE_SHIPPING_THRESHOLD, PROMO_CODES, products as defaultProducts, type Product } from "./products";
import type { CartItem } from "./store";

export function cartTotals(cart: CartItem[], promo: string | null, shippingPrice: number, catalogue: Product[] = defaultProducts) {
  const price = (slug: string) => catalogue.find((p) => p.slug === slug)?.price ?? 0;
  const subtotal = cart.reduce((a, i) => a + price(i.slug) * i.qty, 0);
  const rate = promo ? PROMO_CODES[promo.toUpperCase()] ?? 0 : 0;
  const discount = Math.round(subtotal * rate);
  const shipping = subtotal - discount >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : shippingPrice;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}
