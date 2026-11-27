import { describe, expect, it } from "vitest";
import { cartTotals } from "@/lib/cart-math";

describe("cartTotals", () => {
  it("charges shipping under 35 000 FCFA threshold", () => {
    expect(cartTotals([{ slug: "atlas-cuir-blanc", color: "Blanc", size: 40, qty: 1 }], null, 2500).total).toBe(26500);
  });
  it("offers shipping from 35 000 FCFA threshold", () => {
    expect(cartTotals([{ slug: "atlas-cuir-blanc", color: "Blanc", size: 40, qty: 2 }], null, 2500).shipping).toBe(0);
  });
  it("applies BIENVENUE10 as -10%", () => {
    expect(cartTotals([{ slug: "atlas-cuir-blanc", color: "Blanc", size: 40, qty: 2 }], "bienvenue10", 2500).discount).toBe(4800);
  });
});
