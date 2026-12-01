import { formatPrice } from "@/utils/format-price"

// Shop orders (product page "Commander" form, 2026-12-01) — sent EXACTLY like the cart checkout
// (components/checkout-form.tsx): same Google Sheet fields, then the same WhatsApp confirmation call.
// The Facebook ad pages keep their own sender (components/offre/shared.ts, always free delivery).
export const SHOP_ORDER_URL =
  "https://script.google.com/macros/s/AKfycbyQagx3a8x5-vfVy1afXcWSa0gdTJupjvFoJ6Jn8k3qt1Hp-KRYC6eZTKbUPS-PmhsF/exec"

export type ShopOrderLine = { name: string; price: number; quantity: number; color?: string; image?: string }
export type ShopOrderCustomer = { name: string; phone: string; city: string; address: string }

/** Moroccan mobile/landline: 10 digits starting 05, 06 or 07 (same as the checkout's 10-digit rule, a bit stricter). */
export const PHONE_RE = /^0[5-7]\d{8}$/

/** Delivery fee per city from public/shipping-rates.txt ("City name 35 DH" per line) — same parser as the checkout. */
// rates: lower-case city -> DH; names: the cities as written in the file (for the list), A→Z, no repeats
export async function loadShippingRates(): Promise<{ rates: Record<string, number>; names: string[] }> {
  const text = await fetch("/shipping-rates.txt").then((r) => r.text())
  const rates: Record<string, number> = {}
  const names: string[] = []
  for (const line of text.split(/\r?\n/)) {
    const parts = line.trim().split(/\s+/)
    if (parts.length >= 2) {
      const price = parseInt(parts[parts.length - 2])
      const city = parts.slice(0, parts.length - 2).join(" ")
      if (city && !isNaN(price)) {
        if (!(city.toLowerCase() in rates)) names.push(city)
        rates[city.toLowerCase()] = price
      }
    }
  }
  return { rates, names: names.sort((a, b) => a.localeCompare(b, "fr")) }
}

/** Ids with "Livraison gratuite" right now (live list, never the browser's copy). null = no answer = normal delivery. */
export async function loadFreeShipIds(): Promise<Set<number> | null> {
  try {
    const r = await fetch("/api/free-ship", { cache: "no-store" })
    const d = r.ok ? await r.json() : null
    return d && Array.isArray(d.free) ? new Set(d.free.filter((x: unknown) => typeof x === "number")) : null
  } catch {
    return null
  }
}

export async function sendShopOrder(
  lines: ShopOrderLine[],
  c: ShopOrderCustomer,
  delivery: number,
  freeDelivery: boolean,
): Promise<string> {
  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0)
  const total = subtotal + delivery
  const details =
    lines.map((l) => `${l.name}${l.color ? ` [${l.color}]` : ""} x${l.quantity} (${formatPrice(l.price * l.quantity)})`).join(" + ") +
    (freeDelivery ? " · LIVRAISON GRATUITE" : "")
  const params = new URLSearchParams()
  params.append("nom et prenom", c.name.trim())
  params.append("Téléphone", c.phone)
  params.append("Adresse", `${c.address.trim()}, ${c.city}`)
  params.append("Détails de commande", details)
  params.append("TOTAL", formatPrice(total))
  params.append("delivery", formatPrice(delivery))
  await fetch(SHOP_ORDER_URL, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  })
  // same WhatsApp confirmation call as the checkout (fire and forget)
  fetch("/api/whatsapp-confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: c.name.trim(),
      phone: c.phone,
      city: c.city,
      address: c.address.trim(),
      items: lines.map((l) => ({
        name: l.name,
        price: l.price * l.quantity,
        quantity: l.quantity,
        selectedColor: l.color || "",
        image: l.image || "",
      })),
      total: `${total} DH`,
      delivery: `${delivery} DH`,
    }),
  }).catch(() => {})
  return `EL${Math.floor(100000 + Math.random() * 900000)}`
}
