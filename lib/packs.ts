import { packsProducts } from "@/data/packs-products"
import type { Product } from "@/data/products"

// Shop packs (prices, stock, new packs) are edited at /anoir/packs and stored on the VPS.
// The Facebook-ad offers (/offre) have their own list, edited at /anoir/offres, so an ad price
// (free delivery + ad cost) never changes the shop price.
// data/packs-products.ts is only the fallback when the VPS can't be reached.

// PACKS_VPS_URL lets a local test run point at a test server instead of the real one.
export const PACKS_VPS = process.env.PACKS_VPS_URL || "http://195.201.96.39:5000"
export const PACKS_TAG = "packs"
export const OFFRES_TAG = "offres"

async function fetchList(path: string, init?: RequestInit): Promise<Product[] | null> {
  try {
    const r = await fetch(`${PACKS_VPS}${path}`, { signal: AbortSignal.timeout(5000), ...init })
    if (!r.ok) return null
    const d = (await r.json()) as { packs: Product[] | null }
    return Array.isArray(d.packs) && d.packs.length ? d.packs : null
  } catch {
    return null
  }
}

export const fetchVpsPacks = (init?: RequestInit) => fetchList("/api/packs", init)
export const fetchVpsOffres = (init?: RequestInit) => fetchList("/api/offres", init)

// Cached for 5 minutes; saving in the dashboard clears the cache right away.
export async function getPacks(): Promise<Product[]> {
  return (await fetchVpsPacks({ next: { tags: [PACKS_TAG], revalidate: 300 } })) ?? packsProducts
}

// Offer packs for the ad pages. Until the offers list is saved once, the ad pages show the shop packs.
export async function getOffres(): Promise<Product[]> {
  return (await fetchVpsOffres({ next: { tags: [OFFRES_TAG], revalidate: 300 } })) ?? (await getPacks())
}
