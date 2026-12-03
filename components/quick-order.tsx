"use client"

/* Product page order form (2026-12-01, Anoir: "when the client clicks Acheter maintenant, make it straight like Twins").
   The 4 fields (name, phone, city, address) are ON the product page, with the summary and one "Confirmer" button —
   no cart, no other page. On a phone a bar stays at the bottom ("Commander · total") and brings the customer to the
   form. Orders are sent exactly like the cart checkout (lib/shop-order.ts). Delivery: the city's fee from
   shipping-rates.txt, or free when the product has "Livraison gratuite" in the dashboard (live list, never trusted
   from the browser; no answer = normal fee).
   2026-12-03 (Anoir: "the client adds to the cart, then Acheter maintenant… it counts only the last item"): the form
   now orders EVERYTHING in the cart + the product on screen (not added twice when that product + colour is already
   in the cart: the cart line counts). Cart lines show in the summary with "Retirer"; delivery is free only when
   EVERY line is free (same rule as the checkout); the cart is emptied after the order went out. */
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react"
import { Check, Loader2, ShieldCheck } from "lucide-react"
import type { Product } from "@/data/products"
import { formatPrice } from "@/utils/format-price"
import { PHONE_RE, loadFreeShipIds, loadShippingRates, sendShopOrder, type ShopOrderLine } from "@/lib/shop-order"
import { useCart } from "@/context/cart-context"

export type QuickOrderHandle = { open: () => void }

type Props = {
  product: Product
  quantity: number
  color?: string
  image?: string
  disabled?: boolean
}

type Field = "name" | "phone" | "city" | "address"
// "Fès" = "fes", "Salé " = "sale" (shipping-rates.txt has no accents) — reviewer 2026-12-01
const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim()
const ALIAS: Record<string, string> = { casa: "casablanca", "dar el beida": "casablanca", fez: "fes" }

const ERR: Record<Field, string> = {
  name: "Écrivez votre nom.",
  phone: "Numéro marocain : 06…, 07… ou 05… (10 chiffres).",
  city: "Choisissez une ville de la liste.",
  address: "Écrivez votre adresse (quartier, rue, n°).",
}

export const QuickOrder = forwardRef<QuickOrderHandle, Props>(function QuickOrder(
  { product: p, quantity, color, image, disabled },
  ref,
) {
  const [f, setF] = useState({ name: "", phone: "", city: "", address: "", hp: "" })
  const [errs, setErrs] = useState<Partial<Record<Field, string>>>({})
  const [rates, setRates] = useState<Record<string, number>>({}) // normalised city -> DH
  const [cities, setCities] = useState<string[]>([])
  const [ratesErr, setRatesErr] = useState(false)
  const [freeIds, setFreeIds] = useState<Set<number> | null>(null)
  const [freeReady, setFreeReady] = useState(false) // the live free-delivery list answered (or gave up after 6 s)
  const [busy, setBusy] = useState(false)
  const [sendErr, setSendErr] = useState("")
  const [done, setDone] = useState<{ name: string; ref: string } | null>(null)
  const [barVisible, setBarVisible] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const sending = useRef(false)

  function loadRates() {
    setRatesErr(false)
    loadShippingRates()
      .then(({ rates, names }) => {
        const n: Record<string, number> = {}
        for (const [k, v] of Object.entries(rates)) n[norm(k)] = v
        setRates(n)
        setCities(names)
      })
      .catch(() => setRatesErr(true))
  }
  useEffect(() => {
    loadRates()
    // Confirmer waits for the live list (max 6 s): a free product is never charged delivery just because the
    // page was still loading. No answer = normal delivery (the dashboard rule).
    let alive = true
    const t = window.setTimeout(() => alive && setFreeReady(true), 6000)
    loadFreeShipIds().then((ids) => {
      if (!alive) return
      setFreeIds(ids)
      setFreeReady(true)
      window.clearTimeout(t)
    })
    return () => {
      alive = false
      window.clearTimeout(t)
    }
  }, [])

  // "Acheter maintenant" and the phone bar: bring the form into view and start typing the name
  const open = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    window.setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 450)
  }
  useImperativeHandle(ref, () => ({ open }))

  // phone bar: only while the form is off screen BELOW (not once the customer has passed it)
  useEffect(() => {
    const el = formRef.current
    if (!el || !("IntersectionObserver" in window)) return
    const io = new IntersectionObserver(([e]) => setBarVisible(!e.isIntersecting && e.boundingClientRect.top > 0), { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  }, [done])

  // What this order contains: the cart + the product on screen (unless that product + colour is already in the cart)
  const { items: cartItems, removeItem, clearCart } = useCart()
  const sameAsScreen = (i: { id: number; selectedColor?: string }) => i.id === p.id && (i.selectedColor || "") === (color || "")
  const screenInCart = cartItems.some(sameAsScreen)
  type Line = ShopOrderLine & { id: number; fromCart: boolean }
  const lines: Line[] = [
    ...cartItems.map((i) => ({
      id: i.id,
      name: i.name,
      price: i.price,
      // the product on screen already in the cart: the bigger of the cart's and the page's quantity (reviewer)
      quantity: sameAsScreen(i) ? Math.max(i.quantity, quantity) : i.quantity,
      color: i.selectedColor,
      image: i.image,
      fromCart: true,
    })),
    ...(screenInCart ? [] : [{ id: p.id, name: p.name, price: p.price, quantity, color, image, fromCart: false }]),
  ]
  const count = lines.reduce((n, l) => n + l.quantity, 0)

  // free delivery only when EVERY line is free (Anoir's rule, same as the checkout)
  const free = !!freeIds && lines.length > 0 && lines.every((l) => freeIds.has(l.id))
  const typed = norm(f.city)
  const cityKey = ALIAS[typed] ?? typed
  const cityOk = Object.prototype.hasOwnProperty.call(rates, cityKey)
  const delivery = free ? 0 : cityOk ? rates[cityKey]! : 0
  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0)
  const total = subtotal + delivery

  const set = (k: keyof typeof f, v: string) => {
    if (k === "phone") v = v.replace(/\D/g, "").slice(0, 10)
    setF((x) => ({ ...x, [k]: v }))
    if (k in ERR) setErrs((e) => ({ ...e, [k]: undefined }))
  }

  function check(): boolean {
    const e: Partial<Record<Field, string>> = {}
    if (f.name.trim().length < 2) e.name = ERR.name
    if (!PHONE_RE.test(f.phone)) e.phone = ERR.phone
    if (!cityOk) e.city = ERR.city
    if (f.address.trim().length < 3) e.address = ERR.address
    setErrs(e)
    const first = (Object.keys(e) as Field[])[0]
    if (first) document.getElementById(`qo-${first}`)?.focus()
    return !first
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault()
    if (disabled || !freeReady || sending.current || !check()) return
    sending.current = true
    setBusy(true)
    setSendErr("")
    try {
      const city = cities.find((c) => norm(c) === cityKey) ?? f.city.trim()
      // hidden robot field filled (a robot, or a rare autofill): the order still goes, marked SUSPECT for the team
      const sent = lines.map(({ name, price, quantity, color, image }, i) => ({
        name: f.hp && i === 0 ? `${name} (SUSPECT)` : name,
        price,
        quantity,
        color,
        image,
      }))
      const hadCart = cartItems.length > 0
      const ref = await sendShopOrder(sent, { name: f.name, phone: f.phone, city, address: f.address }, delivery, free)
      if (hadCart) clearCart() // these items are ordered now (like the checkout)
      setDone({ name: f.name.trim(), ref })
    } catch {
      setSendErr("La commande n'est pas partie (connexion). Réessayez.")
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div className="border border-[#C8A46B]/40 bg-[#FBF8F3] p-6 text-center md:p-8">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-[#15110E] text-[#E3C892]"><Check size={22} /></span>
        <p className="mt-4 font-serif text-2xl text-[#1A1612]">Merci {done.name.split(" ")[0]} !</p>
        <p className="mt-2 text-[14px] text-[#1A1612]/65">
          Commande <b>{done.ref}</b> bien reçue. On vous appelle pour confirmer, et vous payez à la livraison.
        </p>
      </div>
    )
  }

  const input =
    "mt-1.5 h-12 w-full border border-black/10 bg-white px-4 text-[15px] text-black outline-none transition-colors focus:border-[#9A7740]"
  const label = "text-[10px] font-medium uppercase tracking-[0.2em] text-black/50"

  return (
    <>
      <form ref={formRef} id="commander" onSubmit={submit} noValidate className="scroll-mt-28 border border-[#C8A46B]/35 bg-[#FBF8F3] p-5 md:p-7">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-serif text-2xl normal-case tracking-normal text-[#1A1612]">Commander</h2>
          <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#9A7740]">Paiement à la livraison</span>
        </div>

        <div className="mt-5 space-y-4">
          <label className="block">
            <span className={label}>Nom complet</span>
            <input id="qo-name" ref={nameRef} value={f.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" className={input} aria-invalid={!!errs.name} aria-describedby="qo-name-e" />
            {errs.name && <span id="qo-name-e" role="alert" className="mt-1 block text-[12px] text-red-700">{errs.name}</span>}
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className={label}>Téléphone</span>
              <input id="qo-phone" value={f.phone} onChange={(e) => set("phone", e.target.value)} inputMode="tel" autoComplete="tel" placeholder="06 12 34 56 78" dir="ltr" className={input} aria-invalid={!!errs.phone} aria-describedby="qo-phone-e" />
              {errs.phone && <span id="qo-phone-e" role="alert" className="mt-1 block text-[12px] text-red-700">{errs.phone}</span>}
            </label>
            <label className="block">
              <span className={label}>Ville</span>
              <input id="qo-city" value={f.city} onChange={(e) => set("city", e.target.value)} list="qo-cities" autoComplete="off" placeholder="Casablanca" className={input} aria-invalid={!!errs.city} aria-describedby="qo-city-e" />
              <datalist id="qo-cities">
                {cities.map((c) => <option key={c} value={c} />)}
              </datalist>
              {errs.city && <span id="qo-city-e" role="alert" className="mt-1 block text-[12px] text-red-700">{errs.city}</span>}
            </label>
          </div>
          <label className="block">
            <span className={label}>Adresse</span>
            <input id="qo-address" value={f.address} onChange={(e) => set("address", e.target.value)} autoComplete="street-address" placeholder="Quartier, rue, n°" className={input} aria-invalid={!!errs.address} aria-describedby="qo-address-e" />
            {errs.address && <span id="qo-address-e" role="alert" className="mt-1 block text-[12px] text-red-700">{errs.address}</span>}
          </label>
          {/* hidden field for robots (people never see it) */}
          <input tabIndex={-1} autoComplete="off" aria-hidden value={f.hp} onChange={(e) => set("hp", e.target.value)} className="absolute -left-[9999px] size-px opacity-0" name="hp_x7" />
          {ratesErr && (
            <p role="alert" className="text-[13px] text-red-700">
              La liste des villes n&apos;a pas chargé (connexion).{" "}
              <button type="button" onClick={loadRates} className="underline">Réessayer</button>
            </p>
          )}
        </div>

        <div className="mt-6 space-y-2 border-t border-black/[0.06] pt-5 text-[14px]">
          {lines.map((l) => (
            <div key={`${l.id}-${l.color || ""}-${l.fromCart ? "c" : "s"}`} className="flex justify-between gap-3 text-black/70">
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="min-w-0 truncate">{l.name}{l.color ? ` · ${l.color}` : ""} × {l.quantity}</span>
                {/* the cart removes by product id (all colours): only offer it when that removes exactly this line */}
                {l.fromCart && lines.length > 1 && l.id !== p.id && cartItems.filter((i) => i.id === l.id).length === 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(l.id)}
                    disabled={busy}
                    className="shrink-0 text-[11px] text-black/40 underline hover:text-red-700"
                  >
                    Retirer
                  </button>
                )}
              </span>
              <span className="shrink-0">{formatPrice(l.price * l.quantity)}</span>
            </div>
          ))}
          <div className="flex justify-between gap-3 text-black/70">
            <span>Livraison</span>
            <span className={free ? "font-semibold text-[#7A5C2E]" : ""}>
              {free ? "Gratuite" : cityOk ? formatPrice(delivery) : "selon la ville"}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-3 pt-2 text-[#1A1612]">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em]">Total à payer</span>
            <span className="font-serif text-2xl">{formatPrice(total)}</span>
          </div>
        </div>

        {sendErr && <p role="alert" className="mt-4 text-[13px] text-red-700">{sendErr}</p>}
        <button
          type="submit"
          disabled={disabled || busy || !freeReady}
          className="mt-5 flex h-14 w-full items-center justify-center gap-2 bg-[#15110E] text-[12px] font-semibold uppercase tracking-[0.22em] text-[#E3C892] transition-colors hover:bg-black disabled:opacity-50"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : null}
          {disabled ? "Épuisé" : busy ? "Envoi…" : !freeReady ? "Chargement…" : `Confirmer la commande · ${formatPrice(total)}`}
        </button>
        <p className="mt-3 flex items-center justify-center gap-2 text-[12px] text-black/50">
          <ShieldCheck size={14} /> On vous appelle pour confirmer · vous payez au livreur
        </p>
      </form>

      {/* phone bar (like Twins): stays at the bottom until the form is on screen */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-black/[0.06] bg-[#FBF8F3]/95 px-4 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2.5 backdrop-blur md:hidden ${
          barVisible && !disabled ? "" : "pointer-events-none translate-y-full opacity-0"
        } transition-all duration-300`}
        aria-hidden={!(barVisible && !disabled)}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-[#1A1612]">{lines.length > 1 ? `${count} articles` : p.name}</p>
          <p className="text-[13px] font-semibold text-[#7A5C2E]">
            {formatPrice(subtotal)} {free ? "· livraison gratuite" : "+ livraison"}
          </p>
        </div>
        <button
          type="button"
          tabIndex={barVisible && !disabled ? 0 : -1}
          onClick={open}
          className="h-12 shrink-0 bg-[#15110E] px-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E3C892]"
        >
          Commander
        </button>
      </div>
      {/* the WhatsApp button moves up while the bar shows, so it never covers "Commander" */}
      {barVisible && !disabled && <style>{`@media (max-width: 767px){ a[aria-label="Contact us on WhatsApp"]{ bottom: calc(84px + env(safe-area-inset-bottom)) !important; } }`}</style>}
    </>
  )
})
