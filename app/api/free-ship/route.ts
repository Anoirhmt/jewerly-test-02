import { NextResponse } from "next/server"
import { getCatalog } from "@/lib/catalog"
import { getPacks } from "@/lib/packs"

// Public: which shop products have "Livraison gratuite" switched on in the dashboard (packs + catalog, live lists,
// 5-min cache cleared on every save). The checkout asks this instead of trusting the cart saved in the browser,
// so switching it OFF in the dashboard counts at once, even for carts filled before.
export const dynamic = "force-dynamic"

export async function GET() {
  const [packs, catalog] = await Promise.all([getPacks(), getCatalog()])
  const free = [...packs, ...catalog].filter((p) => p.freeShip === true && p.inStock !== false).map((p) => p.id)
  return NextResponse.json({ free }, { headers: { "Cache-Control": "no-store" } })
}
