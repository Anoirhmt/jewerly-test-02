import { vpsAuth } from "@/lib/admin-session"

// The Flask app on the VPS. ADMIN_VPS_URL only exists for local tests (a test server instead of the real one).
export const ADMIN_VPS = process.env.ADMIN_VPS_URL || process.env.PACKS_VPS_URL || "http://195.201.96.39:5000"

/** POST JSON to an /admin/... route of the VPS with the admin Basic auth. Never throws: status 0 = no answer. */
export async function vpsPost<T = Record<string, unknown>>(
  path: string,
  body: Record<string, unknown> = {},
  timeoutMs = 8000,
): Promise<{ status: number; data: T & { ok?: boolean; error?: string } }> {
  try {
    const r = await fetch(`${ADMIN_VPS}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: vpsAuth() },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    })
    const data = (await r.json().catch(() => ({}))) as T & { ok?: boolean; error?: string }
    return { status: r.status, data }
  } catch {
    return { status: 0, data: { ok: false, error: "vps" } as T & { ok?: boolean; error?: string } }
  }
}

/** The visitor's address as Vercel gives it (Vercel overwrites these headers, a browser can't fake them there). */
export function clientIp(req: Request): string {
  const raw = req.headers.get("x-real-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0] || ""
  const ip = raw.trim().slice(0, 64)
  return /^[0-9a-fA-F:.]{1,64}$/.test(ip) ? ip : "unknown"
}
