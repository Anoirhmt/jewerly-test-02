import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/admin-session"
import { vpsPost } from "@/lib/admin-vps"

// Phone notifications (Web Push) for new website orders. Needs the dashboard login (middleware + check below).
// The VPS keeps the phones' push addresses and sends the notifications (admin_extras_mod.py).

export const dynamic = "force-dynamic"

const ACTIONS = new Set(["status", "subscribe", "unsubscribe", "test"])

export async function POST(req: Request) {
  const denied = await requireAdmin(req)
  if (denied) return denied
  let body: { action?: string; endpoint?: unknown; sub?: unknown; label?: unknown }
  try {
    const raw = await req.text()
    if (raw.length > 4000) return NextResponse.json({ ok: false, error: "invalid" }, { status: 413 })
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 })
  }
  const action = String(body.action || "")
  if (!ACTIONS.has(action)) return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 })
  const r = await vpsPost(
    `/admin/push/${action}`,
    {
      endpoint: typeof body.endpoint === "string" ? body.endpoint.slice(0, 900) : "",
      sub: body.sub ?? null,
      label: typeof body.label === "string" ? body.label.slice(0, 40) : "",
    },
    action === "test" ? 20000 : 8000,
  )
  if (r.status === 0) return NextResponse.json({ ok: false, error: "vps" }, { status: 502 })
  return NextResponse.json(r.data, { status: r.status, headers: { "Cache-Control": "no-store" } })
}
