import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { type Gender, type Material, type Style } from "@/lib/products";
import { ProductCard } from "@/components/site/ProductCard";
import { Slider } from "@/components/ui/slider";
import { useStore } from "@/lib/store";

interface Search { genre?: string | undefined; promo?: boolean | undefined; q?: string | undefined }

export const Route = createFileRoute("/boutique")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    genre: typeof s["genre"] === "string" ? s["genre"] as string : undefined,
    promo: s["promo"] === true || s["promo"] === "true" ? true : undefined,
    q: typeof s["q"] === "string" ? (s["q"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Boutique — Toutes nos chaussures | Foulée" },
      { name: "description", content: "Filtrez par pointure, genre, style, marque, couleur, matière et prix." },
      { property: "og:title", content: "Boutique Foulée" },
      { property: "og:description", content: "Trouvez la paire parfaite à votre pointure." },
    ],
  }),
  component: Boutique,
});

const GENDERS: Gender[] = ["Homme", "Femme", "Enfant", "Unisex"];
const STYLES: Style[] = ["Baskets", "Bottes", "Escarpins", "Sandales", "Ville", "Sport"];
const MATERIALS: Material[] = ["Cuir", "Toile", "Synthétique"];
const SIZES = [28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45];

function toggle<T>(arr: T[], v: T) { return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]; }

function Boutique() {
  const { products } = useStore();
  const BRANDS = [...new Set(products.map((p) => p.brand))];
  const COLORS = [...new Set(products.flatMap((p) => p.colors.map((c) => c.name)))];
  const search = Route.useSearch();
  const [genders, setGenders] = useState<string[]>(search.genre ? [search.genre] : []);
  const [styles, setStyles] = useState<string[]>([]);
  const [materials, setMaterials] = useState<string[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [colors, setColors] = useState<string[]>([]);
  const [size, setSize] = useState<number | null>(null);
  const [price, setPrice] = useState<[number, number]>([0, 100000]);
  const [sort, setSort] = useState("pop");
  const [key, setKey] = useState(search.genre + String(search.promo) + search.q);
  const k = search.genre + String(search.promo) + search.q;
  if (k !== key) { setKey(k); setGenders(search.genre ? [search.genre] : []); }

  const list = useMemo(() => {
    let r = products.filter((p) =>
      (!genders.length || genders.includes(p.gender)) &&
      (!styles.length || styles.includes(p.style)) &&
      (!materials.length || materials.includes(p.material)) &&
      (!brands.length || brands.includes(p.brand)) &&
      (!colors.length || p.colors.some((c) => colors.includes(c.name))) &&
      (size === null || (p.stock[size] ?? 0) > 0) &&
      p.price >= price[0] && p.price <= price[1] &&
      (!search.promo || !!p.oldPrice) &&
      (!search.q || (p.name + p.brand + p.style).toLowerCase().includes(search.q.toLowerCase())),
    );
    r = [...r].sort((a, b) =>
      sort === "asc" ? a.price - b.price : sort === "desc" ? b.price - a.price :
      sort === "new" ? b.createdAt.localeCompare(a.createdAt) : b.popularity - a.popularity);
    return r;
  }, [genders, styles, materials, brands, colors, size, price, sort, search.promo, search.q]);

  const Group = ({ title, opts, val, set }: { title: string; opts: string[]; val: string[]; set: (v: string[]) => void }) => (
    <div className="border-b py-5">
      <p className="mb-3 text-sm font-semibold">{title}</p>
      <div className="flex flex-wrap gap-2">
        {opts.map((o) => (
          <button key={o} onClick={() => set(toggle(val, o))}
            className={`rounded-full border px-3 py-1 text-sm transition ${val.includes(o) ? "border-ink bg-ink text-ink-foreground" : "hover:border-ink"}`}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="container-page py-10">
      <h1 className="text-4xl font-extrabold md:text-5xl">
        {search.promo ? "Promotions" : search.genre ?? "Toute la boutique"}
      </h1>
      {search.q && <p className="mt-2 text-muted-foreground">Résultats pour « {search.q} »</p>}
      <div className="mt-8 grid gap-10 md:grid-cols-[260px_1fr]">
        <aside>
          <div className="border-b pb-5">
            <p className="mb-3 text-sm font-semibold">Pointure (EU)</p>
            <div className="grid grid-cols-6 gap-1.5">
              {SIZES.map((s) => (
                <button key={s} onClick={() => setSize(size === s ? null : s)}
                  className={`rounded-md border py-1.5 text-xs ${size === s ? "border-primary bg-primary text-primary-foreground" : "hover:border-ink"}`}>{s}</button>
              ))}
            </div>
          </div>
          <Group title="Genre" opts={GENDERS} val={genders} set={setGenders} />
          <Group title="Style" opts={STYLES} val={styles} set={setStyles} />
          <Group title="Marque" opts={BRANDS} val={brands} set={setBrands} />
          <Group title="Couleur" opts={COLORS} val={colors} set={setColors} />
          <Group title="Matière" opts={MATERIALS} val={materials} set={setMaterials} />
          <div className="py-5">
            <p className="mb-4 text-sm font-semibold">Prix : {price[0].toLocaleString("fr-FR")} – {price[1].toLocaleString("fr-FR")} FCFA</p>
            <Slider min={0} max={100000} step={5000} value={price} onValueChange={(v) => setPrice([v[0] ?? 0, v[1] ?? 100000])} />
          </div>
        </aside>
        <div>
          <div className="mb-6 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">{list.length} article(s)</p>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-full border bg-card px-4 py-2 text-sm">
              <option value="pop">Popularité</option>
              <option value="new">Nouveautés</option>
              <option value="asc">Prix croissant</option>
              <option value="desc">Prix décroissant</option>
            </select>
          </div>
          {list.length === 0 ? (
            <p className="rounded-2xl bg-muted p-10 text-center text-muted-foreground">Aucun article ne correspond à vos filtres.</p>
          ) : (
            <div className="grid grid-cols-2 gap-5 lg:grid-cols-3">
              {list.map((p) => <ProductCard key={p.slug} p={p} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
