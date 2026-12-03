import { NextResponse } from "next/server"
import { revalidatePath, revalidateTag } from "next/cache"
import { CATALOG_TAG, fetchVpsCatalogFull, fileCatalog } from "@/lib/catalog"
import { PACKS_VPS, fetchVpsPacks } from "@/lib/packs"
import { requireAdmin, vpsAuth } from "@/lib/admin-session"

// Dashboard (/anoir/packs → "Produits", Montres + Bijoux stones) API for the shop catalog. Needs the dashboard login
// (middleware + requireAdmin); the VPS checks the admin password again on every save.
//   source "vps"  = the list on the server (normal)
//   source "new"  = catalog.json doesn't exist yet: the old code list is shown, the first save creates it
//   source "file" = the server didn't answer: the old code list is shown and SAVING IS BLOCKED (it could erase
//                   products added since) — plan-checker 2026-12-01
export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  const denied = await requireAdmin(req)
  if (denied) return denied
  const [full, packs] = await Promise.all([fetchVpsCatalogFull({ cache: "no-store" }), fetchVpsPacks({ cache: "no-store" })])
  const list = full?.products
  const source = Array.isArray(list) ? "vps" : full && list === null ? "new" : "file"
  return NextResponse.json({
    products: Array.isArray(list) ? list : fileCatalog(),
    source,
    version: full?.version ?? "", // sent back on save: the server refuses it if the list changed meanwhile
    maxId: full?.maxId ?? 0, // highest number ever used (a deleted number is never given again)
    otherIds: (packs ?? []).map((p) => p.id), // ids a new product must not take
  })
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
    const r = await fetch(`${PACKS_VPS}/api/catalog/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: vpsAuth() },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    })
    const data = await r.json()
    if (r.ok && data.ok) {
      revalidateTag(CATALOG_TAG)
      revalidatePath("/femme")
      revalidatePath("/femme/[cat]", "page")
      revalidatePath("/products/[id]", "page")
      revalidatePath("/products")
      revalidatePath("/sitemap.xml") // a product moved into a new Femme stone can make that stone appear (2026-12-03)
    }
    return NextResponse.json(data, { status: r.status })
  } catch {
    return NextResponse.json({ ok: false, error: "vps" }, { status: 502 })
  }
}
