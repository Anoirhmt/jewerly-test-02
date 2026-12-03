import type { Product } from "@/data/products"
import { BIJOUX_CATS, WATCH_CATS, getCatalog } from "@/lib/catalog"
import { getPacks } from "@/lib/packs"
import { type Stone, getStones, isBuiltin, stoneHref } from "@/lib/femme-stones"

// The women's shop (2026-12-01, Anoir: "like Twins, only Femme"). One page per category "stone".
// Since 2026-12-03 the stones (order, name, photo, short text, extra stones) come from the dashboard
// (/anoir/packs "Produits" → lib/femme-stones.ts). Built-ins: /femme = Packs, /femme/montres, /femme/bijoux; an extra
// stone = /femme/<key> and holds the catalog products whose field `stone` is that key.

// img = the photo inside the category's stone (the one chosen in the dashboard, else a light, in-stock product photo)
export type FemmeCircle = { key: string; title: string; href: string; img?: string; count: number }
export type FemmeData = { stones: Stone[]; lists: Record<string, Product[]> }

// only real addresses (same check as PackCard): a bad address saved in the dashboard gives the "E" stone instead.
// An empty image ("") falls back to the first colour's photo.
const okSrc = (s?: string) => (s && (s.startsWith("https://") || s.startsWith("http://") || s.startsWith("/")) ? s : undefined)
const imgOf = (p: Product) => okSrc(p.image || p.variants?.[0]?.image)

/** The extra stone a catalog product belongs to (only if that stone still exists), else undefined. */
export function stoneOf(p: Product, stones: Stone[]): Stone | undefined {
  const k = (p as Product & { stone?: string }).stone
  return k && !isBuiltin(k) ? stones.find((s) => s.key === k) : undefined
}

// Everything comes from the dashboard (/anoir/packs ("Produits")): packs = packs list, montres + bijoux + extra stones =
// catalog list (both on the VPS, 5-min cache, cleared on save). Only products "En stock" with a name are shown — in the
// dashboard "Masqué" (inStock false) hides a product from the shop, for every category.
// Pack 212 has category "watch" but lives in the packs list, so it is only in Packs.
// A product in an extra stone is ONLY there (not also in Montres/Bijoux); its little category word shows the stone name.
export async function femmeData(): Promise<FemmeData> {
  const shown = (p: Product) => p.inStock !== false && (p.name ?? "").trim()
  const [stones, packsAll, catalogAll] = await Promise.all([getStones(), getPacks(), getCatalog()])
  const lists: Record<string, Product[]> = {}
  for (const s of stones) lists[s.key] = []
  lists.packs = packsAll.filter(shown).map((p) => ({ ...p, isPack: true })) // the fallback list has no isPack: keep the pack card
  for (const p of catalogAll.filter(shown)) {
    const extra = stoneOf(p, stones)
    if (extra) {
      lists[extra.key]!.push({ ...p, category: extra.title })
      continue
    }
    const cat = (p.category ?? "").toLowerCase()
    if (WATCH_CATS.includes(cat)) lists.montres!.push(p)
    else if (BIJOUX_CATS.includes(cat)) lists.bijoux!.push(p)
  }
  return { stones, lists }
}

/** Every product shown in the shop, once (search). */
export const allShown = (d: FemmeData) => d.stones.flatMap((s) => d.lists[s.key] ?? [])

/** The stone bar. An extra stone with no product yet is hidden on the shop (it shows in the dashboard). */
export function femmeCircles(d: FemmeData): FemmeCircle[] {
  return d.stones
    .filter((s) => isBuiltin(s.key) || (d.lists[s.key]?.length ?? 0) > 0)
    .map((s) => {
      const list = d.lists[s.key] ?? []
      // in-stock photos first, then sold-out ones
      const photos = [...list.filter((p) => p.inStock !== false), ...list.filter((p) => p.inStock === false)]
        .map(imgOf)
        .filter((x): x is string => !!x)
      // images are not resized (next.config images.unoptimized), so prefer a light photo: original phone photos
      // (IMG_1234.jpeg) and .png files are often 2 MB+ and are only used when nothing lighter exists
      const heavy = (x: string) => /\/IMG_\d+\.jpe?g$/i.test(x) || /\.png$/i.test(x)
      const img = okSrc(s.img) ?? photos.find((x) => !heavy(x)) ?? photos[0]
      return { key: s.key, title: s.title, href: stoneHref(s.key), img, count: list.length }
    })
}
