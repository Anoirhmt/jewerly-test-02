import type { Product } from "@/data/products"
import { BIJOUX_CATS, WATCH_CATS, getCatalog } from "@/lib/catalog"
import { getPacks } from "@/lib/packs"

// The women's shop (2026-12-01, Anoir: "like Twins, only Femme"). One page per category, in this order.
// The "Facettes" bar (stone-cut photos, components/lux/femme-shop.tsx) links them: /femme = Packs, /femme/montres, /femme/bijoux.
export type FemmeKey = "packs" | "montres" | "bijoux"
export const FEMME_CATS: { key: FemmeKey; title: string; href: string }[] = [
  { key: "packs", title: "Packs", href: "/femme" },
  { key: "montres", title: "Montres", href: "/femme/montres" },
  { key: "bijoux", title: "Bijoux", href: "/femme/bijoux" },
]

// img = the photo inside the category's stone (a light, in-stock one when possible)
export type FemmeCircle = { key: FemmeKey; title: string; href: string; img?: string; count: number }

// only real addresses (same check as PackCard): a bad address saved in the dashboard gives the "E" stone instead.
// An empty image ("") falls back to the first colour's photo.
const okSrc = (s?: string) => (s && (s.startsWith("https://") || s.startsWith("http://") || s.startsWith("/")) ? s : undefined)
const imgOf = (p: Product) => okSrc(p.image || p.variants?.[0]?.image)

// Everything comes from the dashboard (/anoir/packs ("Produits")): packs = packs list, montres + bijoux = catalog list (both on
// the VPS, 5-min cache, cleared on save). Only products "En stock" with a name are shown — in the dashboard
// "Masqué" (inStock false) hides a product from the shop, for every category.
// Pack 212 has category "watch" but lives in the packs list, so it is only in Packs.
export async function femmeLists(): Promise<Record<FemmeKey, Product[]>> {
  const shown = (p: Product) => p.inStock !== false && (p.name ?? "").trim()
  const packs = (await getPacks())
    .filter(shown)
    .map((p) => ({ ...p, isPack: true })) // the fallback list has no isPack: keep the pack card either way
  const catalog = (await getCatalog()).filter(shown)
  const montres = catalog.filter((p) => WATCH_CATS.includes((p.category ?? "").toLowerCase()))
  const bijoux = catalog.filter((p) => BIJOUX_CATS.includes((p.category ?? "").toLowerCase()))
  return { packs, montres, bijoux }
}

export function femmeCircles(lists: Record<FemmeKey, Product[]>): FemmeCircle[] {
  return FEMME_CATS.map((c) => {
    // in-stock photos first, then sold-out ones
    const photos = [...lists[c.key].filter((p) => p.inStock !== false), ...lists[c.key].filter((p) => p.inStock === false)]
      .map(imgOf)
      .filter((s): s is string => !!s)
    // images are not resized (next.config images.unoptimized), so prefer a light photo: original phone photos
    // (IMG_1234.jpeg) and .png files are often 2 MB+ and are only used when nothing lighter exists
    const heavy = (s: string) => /\/IMG_\d+\.jpe?g$/i.test(s) || /\.png$/i.test(s)
    const img = photos.find((s) => !heavy(s)) ?? photos[0]
    return { ...c, img, count: lists[c.key].length }
  })
}
