import { NextResponse } from "next/server"
import { revalidatePath, revalidateTag } from "next/cache"
import { CATALOG_TAG } from "@/lib/catalog"
import { PACKS_TAG, PACKS_VPS } from "@/lib/packs"
import { requireAdmin, vpsAuth } from "@/lib/admin-session"

// « Déplacer des produits » (2026-12-26, temporary tool for Anoir's shop setup): moves products between the Femme
// stones (Packs <-> Montres / Bijoux / extra stones) in ONE server call (VPS move_mod.py), same product number.
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  const denied = await requireAdmin(req)
  if (denied) return denied
  let body: { ids?: unknown; to?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: "json" }, { status: 400 })
  }
  try {
    const r = await fetch(`${PACKS_VPS}/api/products/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: vpsAuth() },
      body: JSON.stringify({ ids: body.ids, to: body.to }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    })
    const data = await r.json()
    if (r.ok && data.ok) {
      revalidateTag(PACKS_TAG)
      revalidateTag(CATALOG_TAG)
      revalidatePath("/femme")
      revalidatePath("/femme/[cat]", "page")
      revalidatePath("/products/[id]", "page")
      revalidatePath("/products")
      revalidatePath("/offre")
      revalidatePath("/offre/[id]", "page")
      revalidatePath("/sitemap.xml")
    }
    return NextResponse.json(data, { status: r.status })
  } catch {
    return NextResponse.json({ ok: false, error: "vps" }, { status: 502 })
  }
}
