"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion"
import { ChevronDown, Volume2, VolumeX } from "lucide-react"
import { El_Messiri, Cormorant_Garamond } from "next/font/google"
import type { Product } from "@/data/products"
import { track } from "@/lib/fb-pixel"
import { formatPrice } from "@/utils/format-price"
import { OrderForm, type OrderFormHandle } from "./order-form"
import { LOGO_URL, WHATSAPP, deliveryFeeOf, packTitles } from "./shared"
import { WaIcon } from "./pack-landing"
import { lumiereContent } from "./lumiere-content"

// "Lumière" ad page (elarain.store/offre/220): a quiet day-and-night page for gift jewellery.
// Video first, the price right under it, one memorable band where the two halves meet, then the order form.

const messiri = El_Messiri({ subsets: ["arabic", "latin"], weight: ["500", "600", "700"], display: "swap" })
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], style: ["normal", "italic"], display: "swap" })

const INK = "#17204b" // night navy (the moon side and all text accents)
const GOLD = "#c79a3f" // sun gold
const SNOW = "#fafafc" // cool white, like the fur in the photo

export function LumiereLanding({ pack: p, arabicFont }: { pack: Product; arabicFont: string }) {
  const t = useMemo(() => packTitles(p), [p])
  const fee = deliveryFeeOf(p)
  const c = useMemo(() => lumiereContent(p.id, fee), [p.id, fee])
  const { ink, gold, snow, heroBg } = c.theme ?? { ink: INK, gold: GOLD, snow: SNOW, heroBg: "#0d1230" }
  const inkRgb = hexRgb(ink)
  const line = (a: number) => `rgba(${inkRgb},${a})`
  // The gift picture is skipped when it would only repeat the top picture.
  const giftImage = c.giftImage ?? (p.video ? p.image : undefined)
  const [color, setColor] = useState<string | undefined>(p.variants?.[0]?.color)
  const [muted, setMuted] = useState(true)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [formVisible, setFormVisible] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const formBox = useRef<HTMLDivElement>(null)
  const form = useRef<OrderFormHandle>(null)
  const discount = p.originalPrice && p.originalPrice > p.price ? Math.round((1 - p.price / p.originalPrice) * 100) : 0

  useEffect(() => {
    track("ViewContent", { content_ids: [String(p.id)], content_type: "product", value: p.price, currency: "MAD" })
  }, [p])

  useEffect(() => {
    const el = formBox.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setFormVisible(!!e?.isIntersecting), { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  function goToForm() {
    formBox.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    setTimeout(() => form.current?.focus(), 450)
  }

  function toggleSound() {
    const v = video.current
    if (!v) return
    v.muted = !v.muted
    setMuted(v.muted)
    if (!v.muted) v.play().catch(() => {})
  }

  return (
    <div
      dir="rtl"
      lang="ar"
      className={`${arabicFont} min-h-screen text-neutral-900`}
      style={{ background: snow, ["--oa" as string]: ink, ["--oa-ring" as string]: line(0.14), ["--oa-shadow" as string]: line(0.55), ["--lm" as string]: inkRgb }}
    >
      <header className="flex items-center justify-center gap-2 py-3">
        {/* Not a link: ad visitors stay on this page. */}
        <img src={LOGO_URL} alt="" className="h-9 w-9 rounded-full object-contain" />
        <span className={`${cormorant.className} text-[17px] font-semibold uppercase tracking-[0.32em]`} style={{ color: ink }} dir="ltr">
          Elarain
        </span>
      </header>

      <main className="mx-auto max-w-md px-4 pb-32 lg:max-w-5xl lg:grid lg:grid-cols-[minmax(0,420px)_1fr] lg:items-start lg:gap-12 lg:pb-16">
        {/* Video (the photo shows while it loads, or when the phone blocks autoplay) */}
        <section className="lg:sticky lg:top-4">
          <div className="relative overflow-hidden rounded-[22px] shadow-[0_30px_60px_-40px_rgba(var(--lm),0.8)]" style={{ background: heroBg }}>
            {p.video ? (
              <video
                ref={video}
                src={p.video}
                poster={c.heroPoster ?? p.image}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                className="h-[52vh] w-full object-contain"
                style={{ background: heroBg }}
              />
            ) : (
              <img src={p.image} alt={t.fr} className="h-[52vh] w-full object-contain" />
            )}
            {p.video && (
              <button
                type="button"
                onClick={toggleSound}
                aria-label="Son"
                aria-pressed={!muted}
                className="absolute bottom-3 left-3 grid size-10 place-items-center rounded-full bg-black/35 text-white backdrop-blur"
              >
                {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
            )}
            {discount > 0 && (
              <span className="absolute right-3 top-3 rounded-full px-3 py-1 text-[12px] font-bold text-white" style={{ background: ink }} dir="ltr">
                -{discount}%
              </span>
            )}
          </div>
        </section>

        <section className="mt-6 lg:mt-2">
          {/* Title + price */}
          <h1 className={`${messiri.className} text-[27px] font-semibold leading-[1.3]`} style={{ color: ink }}>
            {t.ar}
          </h1>
          <p className={`${cormorant.className} mt-1 text-[19px] italic text-neutral-500`} dir="ltr">
            {c.subtitleFr}
          </p>

          <div className="mt-5 flex items-end justify-between gap-4 border-y py-4" style={{ borderColor: line(0.12) }}>
            <div dir="ltr" className="leading-none">
              <span className={`${messiri.className} text-[44px] font-semibold`} style={{ color: ink }}>
                {p.price}
              </span>
              <span className="ml-1 text-[17px] font-bold" style={{ color: ink }}>
                DH
              </span>
              {discount > 0 && <span className="ml-3 text-[17px] text-neutral-400 line-through">{p.originalPrice} DH</span>}
            </div>
            <div className="text-left text-[13px] leading-snug text-neutral-600">
              <p dir="ltr">{fee ? `+ ${fee} DH livraison` : "Livraison gratuite"}</p>
              <p>الدفع عند الاستلام</p>
            </div>
          </div>
          <p className="mt-4 text-[15.5px] leading-relaxed text-neutral-700">{c.promise}</p>

          {/* Order form */}
          <div
            ref={formBox}
            id="commander"
            className="mt-6 scroll-mt-4 rounded-[24px] bg-white p-5 shadow-[0_30px_60px_-44px_rgba(var(--lm),0.9)] ring-1"
            style={{ ["--tw-ring-color" as string]: line(0.1) }}
          >
            <p className={`${messiri.className} mb-4 text-center text-[21px] font-semibold`} style={{ color: ink }}>
              اطلبي دابا
            </p>
            <OrderForm ref={form} pack={p} titles={t} color={color} onColorChange={setColor} showSummary={false} accent={ink} />
          </div>

          {/* The memorable part: the two halves meet */}
          {c.pair && <DayNight pair={c.pair} displayFont={messiri.className} />}

          {/* The poster, whole */}
          <figure className="mt-10">
            {giftImage && <img src={giftImage} alt={t.fr} loading="lazy" className="mb-5 w-full rounded-[22px] object-cover" />}
            <figcaption>
              <h2 className={`${messiri.className} text-[23px] font-semibold`} style={{ color: ink }}>
                {c.giftTitle}
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{c.giftText}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {c.occasions.map((o) => (
                  <li key={o} className="rounded-full border px-3.5 py-1.5 text-[13px] text-neutral-700" style={{ borderColor: line(0.18) }}>
                    {o}
                  </li>
                ))}
              </ul>
            </figcaption>
          </figure>

          {/* What arrives */}
          {c.photos && c.photos.length > 0 ? (
            <div className="mt-10">
              <h2 className={`${messiri.className} text-[21px] font-semibold`} style={{ color: ink }}>
                شنو غادي يوصلك
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {c.photos.map((ph) => (
                  <img key={ph.src} src={ph.src} alt={ph.alt} loading="lazy" className="aspect-square w-full rounded-[18px] object-cover" />
                ))}
              </div>
            </div>
          ) : p.packContents && p.packContents.length > 0 && (
            <div className="mt-10">
              <h2 className={`${messiri.className} text-[21px] font-semibold`} style={{ color: ink }}>
                شنو غادي يوصلك
              </h2>
              <ul className="mt-3 divide-y rounded-[18px] bg-white px-4" style={{ borderColor: line(0.08) }}>
                {p.packContents.map((x) => (
                  <li key={x} className="flex items-center gap-3 py-3.5 text-[15px]" dir="auto">
                    <span className="size-2 shrink-0 rounded-full" style={{ background: gold }} />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* How it works */}
          <ol className="mt-10 grid grid-cols-3 gap-2 text-center text-[12.5px]">
            {[
              { n: 1, ar: "عمّري الفورمولير", fr: "Commandez" },
              { n: 2, ar: "كنتاصلو بيك نأكدو", fr: "On confirme" },
              { n: 3, ar: "توصلك وتخلصي", fr: "Payez à la livraison" },
            ].map((s) => (
              <li key={s.n} className="px-1 py-2">
                <span
                  className={`${messiri.className} mx-auto grid size-9 place-items-center rounded-full border text-[15px] font-semibold`}
                  style={{ color: ink, borderColor: line(0.25) }}
                >
                  {s.n}
                </span>
                <p className="mt-2 font-bold leading-tight">{s.ar}</p>
                <p className="text-[10.5px] text-neutral-500" dir="ltr">
                  {s.fr}
                </p>
              </li>
            ))}
          </ol>

          {/* FAQ */}
          <div className="mt-8">
            <h2 className={`${messiri.className} text-center text-[21px] font-semibold`} style={{ color: ink }}>
              أسئلة متكررة
            </h2>
            <div className="mt-3 divide-y rounded-[18px] bg-white" style={{ borderColor: line(0.08) }}>
              {c.faq.map((f, i) => (
                <div key={f.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    aria-expanded={openFaq === i}
                    className="flex w-full items-center justify-between gap-3 px-4 py-4 text-right text-[14.5px] font-bold"
                  >
                    {f.q}
                    <ChevronDown size={18} className={`shrink-0 text-neutral-400 transition ${openFaq === i ? "rotate-180" : ""}`} />
                  </button>
                  {openFaq === i && <p className="px-4 pb-4 text-[14px] leading-relaxed text-neutral-600">{f.a}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="pb-32 text-center text-[12px] text-neutral-400 lg:pb-10">© {new Date().getFullYear()} Elarain Jewelry</footer>

      {/* Sticky order bar (phones) */}
      <AnimatePresence>
        {!formVisible && (
          <motion.div
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 backdrop-blur lg:hidden"
            style={{ borderColor: line(0.1) }}
          >
            <div className="mx-auto flex max-w-md items-center gap-3">
              <div className="shrink-0 leading-tight" dir="ltr">
                <p className="text-[21px] font-extrabold" style={{ color: ink }}>
                  {formatPrice(p.price)}
                </p>
                <p className="text-[11px] text-neutral-500">{fee ? `+ ${fee} DH livraison` : "Livraison gratuite"}</p>
              </div>
              <button
                type="button"
                onClick={goToForm}
                className="flex-1 rounded-full py-3.5 text-[17px] font-bold text-white active:scale-[0.98]"
                style={{ background: ink }}
              >
                اطلبي الآن
              </button>
              <a
                href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`سلام، بغيت نسول على ${t.ar}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="grid size-12 shrink-0 place-items-center rounded-full bg-[#25D366] text-white"
              >
                <WaIcon />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// "#3d2a1c" -> "61,42,28" (theme colours must be 6-digit hex)
function hexRgb(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16)
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`
}

// Day half (sun, gold) and night half (moon, silver) slide together once when the band comes on screen.
function DayNight({
  pair,
  displayFont,
}: {
  pair: NonNullable<ReturnType<typeof lumiereContent>["pair"]>
  displayFont: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { once: true, margin: "-20% 0px" })
  const still = useReducedMotion()
  const gap = still || seen ? 0 : 28

  return (
    <div ref={ref} className="mt-10">
      <div className="grid grid-cols-2 overflow-hidden rounded-[22px] shadow-[0_30px_60px_-44px_rgba(23,32,75,0.9)]">
        {/* Right (first in Arabic): day */}
        <div className="relative flex flex-col items-center bg-white px-3 pb-6 pt-7 text-center">
          <motion.div animate={{ x: gap }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}>
            <SunMark />
          </motion.div>
          <p className="mt-3 text-[12.5px] text-neutral-500">{pair.a.label}</p>
          <p className={`${displayFont} text-[24px] font-semibold`} style={{ color: GOLD }}>
            {pair.a.title}
          </p>
        </div>
        {/* Left: night */}
        <div className="relative flex flex-col items-center px-3 pb-6 pt-7 text-center" style={{ background: INK }}>
          <Stars />
          <motion.div animate={{ x: -gap }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}>
            <MoonMark />
          </motion.div>
          <p className="mt-3 text-[12.5px] text-white/60">{pair.b.label}</p>
          <p className={`${displayFont} text-[24px] font-semibold text-[#dfe3ee]`}>{pair.b.title}</p>
        </div>
      </div>
      <p className="mt-4 text-center text-[15px] text-neutral-700">{pair.together}</p>
    </div>
  )
}

function SunMark() {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden>
      {Array.from({ length: 12 }).map((_, i) => (
        <path key={i} d="M32 3 L34.6 14 L29.4 14 Z" fill={GOLD} transform={`rotate(${i * 30} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="14" fill={GOLD} />
      <circle cx="32" cy="32" r="10" fill="#fff8e6" />
      <circle cx="32" cy="32" r="6" fill="#f1dca6" />
    </svg>
  )
}

function MoonMark() {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden>
      <defs>
        <mask id="lumiere-moon">
          <rect width="64" height="64" fill="white" />
          <circle cx="42" cy="26" r="20" fill="black" />
        </mask>
      </defs>
      <circle cx="30" cy="34" r="22" fill="#d9dde8" mask="url(#lumiere-moon)" />
      <circle cx="16" cy="40" r="2" fill="#2c3a7a" />
      <circle cx="22" cy="50" r="1.6" fill="#2c3a7a" />
    </svg>
  )
}

function Stars() {
  const dots = [
    [14, 18, 1.4],
    [80, 12, 1],
    [70, 40, 1.6],
    [22, 70, 1],
    [86, 78, 1.3],
    [48, 88, 1],
  ]
  return (
    <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      {dots.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r * 0.6} fill="white" opacity="0.55" />
      ))}
    </svg>
  )
}
