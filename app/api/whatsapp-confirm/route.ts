import { NextResponse } from 'next/server'
import { vpsAuth } from '@/lib/admin-session'

const VPS = 'http://195.201.96.39:5000'

// Proof for the VPS that the request comes from this website: the dashboard's admin password, which only exists in
// Vercel's private settings (VPS_ADMIN_PASSWORD, already used by /anoir) — never in this public code. The old
// order key that was visible on GitHub is refused by the VPS since 2026-12-01. ORDER_CONFIRM_TOKEN (optional, private)
// is still sent when set. Without any of them no confirmation is asked; the order itself (Google Sheet) is not affected.
const TOKEN = (process.env.ORDER_CONFIRM_TOKEN || '').trim()
const HAS_ADMIN = (process.env.VPS_ADMIN_PASSWORD || '').length > 0

export const maxDuration = 30

// This address is public (the checkout calls it from the browser), so it only passes on what a real order looks
// like: a Moroccan phone, short texts, no links. The VPS also limits how many confirmations a phone / an hour gets.
const PHONE_RE = /^0[5-7]\d{8}$/
const LINK_RE = /https?:|www\.|\.(com|net|org|ma|me|ly|io|xyz|link)\b/i

type Item = { name?: unknown; price?: unknown; quantity?: unknown; selectedColor?: unknown; image?: unknown }

function text(v: unknown, max: number): string | null {
  const s = typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : ''
  if (s.length > max || LINK_RE.test(s)) return null
  return s
}

function clean(body: Record<string, unknown>) {
  const phone = typeof body.phone === 'string' ? body.phone.replace(/\D/g, '') : ''
  if (!PHONE_RE.test(phone)) return null
  const name = text(body.name, 60)
  const city = text(body.city, 60)
  const address = text(body.address, 200)
  const total = text(body.total, 20)
  const delivery = text(body.delivery, 20)
  if ([name, city, address, total, delivery].some((x) => x === null)) return null
  const raw = Array.isArray(body.items) ? (body.items as Item[]) : []
  if (raw.length < 1 || raw.length > 10) return null
  const items = []
  for (const it of raw) {
    const n = text(it?.name, 120)
    const c = text(it?.selectedColor ?? '', 30)
    const q = Number(it?.quantity)
    const p = Number(it?.price)
    if (n === null || !n || c === null || !(q >= 1 && q <= 50) || !(p >= 0 && p <= 100000)) return null
    const img = typeof it?.image === 'string' && it.image.length <= 500 && /^(https:\/\/|\/)/.test(it.image) ? it.image : ''
    items.push({ name: n, price: p, quantity: q, selectedColor: c, image: img })
  }
  return { name, phone, city, address, items, total, delivery }
}

export async function POST(req: Request) {
  if (!HAS_ADMIN && TOKEN.length < 32) {
    console.error('[whatsapp-confirm] neither VPS_ADMIN_PASSWORD nor ORDER_CONFIRM_TOKEN is set on Vercel')
    return NextResponse.json({ ok: false, error: 'not-configured' }, { status: 503 })
  }
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'json' }, { status: 400 })
  }
  // an empty body is passed on as is: the VPS answers "phone required" (used to test the key, sends nothing)
  const isEmpty = body && typeof body === 'object' && Object.keys(body).length === 0
  const data = isEmpty ? {} : clean(body ?? {})
  if (!data) return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 })
  try {
    const res = await fetch(`${VPS}/api/order-confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(HAS_ADMIN ? { Authorization: vpsAuth() } : {}),
        ...(TOKEN.length >= 32 ? { 'X-Order-Token': TOKEN } : {}),
      },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(20000),
    })
    const out = (await res.json().catch(() => ({}))) as Record<string, unknown>
    if (res.ok) return NextResponse.json({ ok: true })
    // 400 = the VPS refused the data, 401 = wrong key; anything else: no server details to the public
    if (res.status === 400 || res.status === 401) {
      return NextResponse.json({ ok: false, error: typeof out.error === 'string' ? out.error.slice(0, 40) : 'refused' }, { status: res.status })
    }
    return NextResponse.json({ ok: false, error: 'vps' }, { status: 502 })
  } catch {
    return NextResponse.json({ ok: false, error: 'vps' }, { status: 502 })
  }
}
