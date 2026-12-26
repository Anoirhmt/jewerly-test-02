import { NextResponse } from "next/server"
import { revalidatePath, revalidateTag } from "next/cache"
import { packsProducts } from "@/data/packs-products"
import type { Product } from "@/data/products"
import { PACKS_TAG, PACKS_VPS } from "@/lib/packs"
import { fetchVpsCatalogFull, fileCatalog } from "@/lib/catalog"
import { requireAdmin, vpsAuth } from "@/lib/admin-session"

// Dashboard (/anoir/packs) API. Needs the dashboard login; the VPS checks the admin password on every save.

export const dynamic = "force-dynamic"

// packs.json version from the VPS (2026-12-26, move tool): sent back on save so an old screen can't drop a pack
// that was moved in meanwhile. "" = the VPS doesn't give one (old server): the save works as before.
async function vpsPacksVersioned(): Promise<{ packs: Product[] | null; version: string }> {
  try {
    const r = await fetch(`${PACKS_VPS}/api/packs`, { cache: "no-store", signal: AbortSignal.timeout(5000) })
    if (!r.ok) return { packs: null, version: "" }
    const d = (await r.json()) as { packs?: Product[] | null; version?: string }
    return { packs: Array.isArray(d.packs) && d.packs.length ? d.packs : null, version: typeof d.version === "string" ? d.version : "" }
  } catch {
    return { packs: null, version: "" }
  }
}

export async function GET() {
  const [{ packs, version }, full] = await Promise.all([vpsPacksVersioned(), fetchVpsCatalogFull({ cache: "no-store" })])
  // otherIds = numbers a NEW pack must not take: the montres/bijoux (or the old code list until the catalog exists)
  // and the highest catalog number ever used (so a deleted montre's number is never reused by a pack either)
  const catalog = full?.products
  const otherIds = [...(Array.isArray(catalog) ? catalog : fileCatalog()).map((p) => p.id), full?.maxId ?? 0]
  return NextResponse.json({ packs: packs ?? packsProducts, source: packs ? "vps" : "file", otherIds, version })
}

export async function POST(req: Request) {
  const denied = await requireAdmin(req)
  if (denied) return denied
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: "json" }, { status: 400 })
  }
  try {
    const r = await fetch(`${PACKS_VPS}/api/packs/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: vpsAuth() },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    })
    const data = await r.json()
    if (r.ok && data.ok) {
      revalidateTag(PACKS_TAG)
      revalidatePath("/offre/[id]", "page")
      revalidatePath("/offre")
      revalidatePath("/femme") // the shop's packs page (old /packs redirects there)
      revalidatePath("/femme/[cat]", "page") // circle photos + counts
    }
    return NextResponse.json(data, { status: r.status })
  } catch {
    return NextResponse.json({ ok: false, error: "vps" }, { status: 502 })
  }
}
