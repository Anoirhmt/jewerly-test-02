import type { Product } from "@/data/products"
import { managementProducts } from "@/data/watche-products"
import { collectionProducts } from "@/data/collection-products"
import { PACKS_VPS } from "@/lib/packs"

// Shop catalog = Montres + Bijoux (2026-12-01). Edited by Anoir at /anoir/packs ("Produits") and stored on the VPS
// (/root/waha_bot/catalog.json, GET /api/catalog). The old code lists (data/watche-products.ts,
// data/collection-products.ts) are only the fallback while the VPS can't be reached or before the first save.
export const CATALOG_TAG = "catalog"
export const WATCH_CATS = ["watch"]
export const BIJOUX_CATS = ["bracelet", "collier", "bague", "boucles", "parure", "accessoire"]

/** The old code lists (named + priced products only) — fallback, and the seed of catalog.json. */
export function fileCatalog(): Product[] {
  return [...managementProducts, ...collectionProducts].filter((p) => (p.name ?? "").trim() && p.price >= 1)
}

export type CatalogAnswer = { products: Product[] | null; version: string; maxId: number }

/** The VPS answer (version + highest number ever used are for the dashboard editor); undefined = no answer. */
export async function fetchVpsCatalogFull(init?: RequestInit): Promise<CatalogAnswer | undefined> {
  try {
    const r = await fetch(`${PACKS_VPS}/api/catalog`, { signal: AbortSignal.timeout(5000), ...init })
    if (!r.ok) return undefined
    const d = (await r.json()) as Partial<CatalogAnswer>
    if (d.products !== null && !Array.isArray(d.products)) return undefined
    return { products: d.products ?? null, version: String(d.version ?? ""), maxId: Number(d.maxId) || 0 }
  } catch {
    return undefined
  }
}

/** products = list; null = catalog.json doesn't exist yet; undefined = the VPS didn't answer. */
export async function fetchVpsCatalog(init?: RequestInit): Promise<Product[] | null | undefined> {
  const d = await fetchVpsCatalogFull(init)
  return d === undefined ? undefined : d.products
}

// Cached for 5 minutes; saving in the dashboard clears the cache right away.
export async function getCatalog(): Promise<Product[]> {
  const list = await fetchVpsCatalog({ next: { tags: [CATALOG_TAG], revalidate: 300 } })
  return Array.isArray(list) && list.length ? list : fileCatalog()
}
