import { NextResponse } from "next/server"
import { revalidatePath, revalidateTag } from "next/cache"
import { DEFAULT_STONES, STONES_TAG, fetchVpsStones } from "@/lib/femme-stones"
import { PACKS_VPS } from "@/lib/packs"
import { requireAdmin, vpsAuth } from "@/lib/admin-session"

// Dashboard (/anoir/packs → "Produits") API for the Femme page's category stones (2026-12-03). Needs the dashboard login
// (middleware + requireAdmin); the VPS checks the admin password again on every save and refuses:
//   - a list without packs / montres / bijoux, a bad key/name/photo, more than 12 stones;
//   - a save made from an older copy (409 "changed": another phone saved in between);
//   - removing an extra stone that still has products (409 "stone-has-products").
// source "vps" = the server's list; "new" = no list saved yet (the 3 built-ins); "down" = no answer: saving is blocked.
export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  const denied = await requireAdmin(req)
  if (denied) return denied
  const d = await fetchVpsStones({ cache: "no-store" })
  return NextResponse.json({
    stones: d?.stones ?? DEFAULT_STONES,
    version: d?.version ?? "",
    source: !d ? "down" : d.stones ? "vps" : "new",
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
    const r = await fetch(`${PACKS_VPS}/api/femme-stones/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: vpsAuth() },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    })
    const data = await r.json()
    if (r.ok && data.ok) {
      revalidateTag(STONES_TAG)
      revalidatePath("/femme")
      revalidatePath("/femme/[cat]", "page")
      revalidatePath("/products/[id]", "page")
      revalidatePath("/products")
      revalidatePath("/sitemap.xml")
    }
    return NextResponse.json(data, { status: r.status })
  } catch {
    return NextResponse.json({ ok: false, error: "vps" }, { status: 502 })
  }
}
