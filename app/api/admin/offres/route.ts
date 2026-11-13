import { NextResponse } from "next/server"
import { revalidatePath, revalidateTag } from "next/cache"
import { packsProducts } from "@/data/packs-products"
import { OFFRES_TAG, PACKS_VPS, fetchVpsOffres, fetchVpsPacks } from "@/lib/packs"
import { requireAdmin, vpsAuth } from "@/lib/admin-session"

// Dashboard (/anoir/offres) API for the Facebook-ad offer packs. Separate from the shop packs:
// saving here only changes elarain.store/offre pages. Photos use /api/admin/packs/image.

export const dynamic = "force-dynamic"

export async function GET() {
  const offres = await fetchVpsOffres({ cache: "no-store" })
  if (offres) return NextResponse.json({ packs: offres, source: "vps" })
  // Never saved yet: start from a copy of the shop packs.
  const packs = await fetchVpsPacks({ cache: "no-store" })
  return NextResponse.json({ packs: packs ?? packsProducts, source: packs ? "copy" : "file" })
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
    const r = await fetch(`${PACKS_VPS}/api/offres/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: vpsAuth() },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    })
    const data = await r.json()
    if (r.ok && data.ok) {
      revalidateTag(OFFRES_TAG)
      revalidatePath("/offre/[id]", "page")
      revalidatePath("/offre")
    }
    return NextResponse.json(data, { status: r.status })
  } catch {
    return NextResponse.json({ ok: false, error: "vps" }, { status: 502 })
  }
}
