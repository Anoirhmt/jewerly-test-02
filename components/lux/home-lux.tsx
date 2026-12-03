"use client"

/*
 * Elarain home — "Maison" redesign (2026-11-30).
 * Editorial layout, espresso + champagne palette, arched category cards. Colours are local to these
 * components (no global token is changed), so /offre, /anoir and the other pages keep their look.
 */
import Image from "next/image"
import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowRight, ArrowUpRight, Gem, ShieldCheck, Truck, Wallet } from "lucide-react"
import { formatPrice } from "@/utils/format-price"
import type { Product } from "@/data/products"

const ease = [0.22, 1, 0.36, 1] as const
const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-40px" },
  transition: { duration: 0.9, ease },
}

const imgOf = (p?: Product) => p?.image ?? p?.variants?.[0]?.image

/* ── 1. HERO: split screen ─────────────────────────────────────────── */
export function LuxHero({ feature }: { feature?: Product }) {
  return (
    <section className="relative overflow-hidden bg-[#15110E] text-[#F4EDE3]">
      <div className="pointer-events-none absolute -left-40 top-1/3 size-[520px] rounded-full bg-[#C8A46B]/10 blur-[120px]" />
      <div className="relative mx-auto grid max-w-[1320px] items-center gap-10 px-5 pb-14 pt-10 sm:px-10 md:grid-cols-[1.05fr_1fr] md:gap-16 md:pb-24 md:pt-24">
        <div className="order-2 md:order-1">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease }}
            className="flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.42em] text-[#C8A46B]"
          >
            <span className="h-px w-10 bg-[#C8A46B]/60" /> Maison Elarain · Maroc
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1, delay: 0.1, ease }}
            className="mt-6 font-serif text-[44px] leading-[1.02] tracking-[-0.01em] sm:text-6xl md:text-[84px]"
          >
            L&apos;art de
            <br />
            <span className="italic text-[#E3C892]">l&apos;éternité</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2, ease }}
            className="mt-6 max-w-md text-[15px] leading-relaxed text-[#F4EDE3]/65"
          >
            Packs, montres et bijoux pour femme, choisis pièce par pièce pour sublimer chaque jour et chaque cadeau.
            Livrés partout au Maroc, payés à la livraison.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.3, ease }}
            className="mt-9 flex flex-wrap gap-3"
          >
            <Link
              href="/femme"
              className="group inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-[#E9D2A0] via-[#C8A46B] to-[#A9844A] px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#1A140C] shadow-[0_14px_40px_-12px_rgba(200,164,107,.55)] transition-transform hover:-translate-y-0.5"
            >
              Femme <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </motion.div>
          <div className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-[#F4EDE3]/10 pt-6 text-[11px] leading-snug text-[#F4EDE3]/55">
            <span><b className="block font-serif text-lg font-normal text-[#E3C892]">24–48h</b>Livraison</span>
            <span><b className="block font-serif text-lg font-normal text-[#E3C892]">0 DH</b>à payer en ligne</span>
            <span><b className="block font-serif text-lg font-normal text-[#E3C892]">Coffret</b>offert & soigné</span>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.3, ease }}
          className="relative order-1 md:order-2"
        >
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[520px] overflow-hidden rounded-t-[999px] rounded-b-[28px] border border-[#C8A46B]/25 bg-[#211a14] shadow-[0_40px_90px_-40px_rgba(0,0,0,.8)]">
            <Image
              src="/hero-montre-soie.webp" /* 65 KB portrait crop of the 1.2 MB Gemini PNG (same framing) */
              alt="Montre Elarain sur soie dorée"
              fill
              priority
              sizes="(max-width: 768px) 92vw, 520px"
              className="object-cover"
              style={{ objectPosition: "center 45%" }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#15110E]/70 via-transparent to-transparent" />
          </div>
          {feature && imgOf(feature) && (
            <Link
              href={`/products/${feature.id}`}
              className="absolute -bottom-6 left-2 flex w-[250px] items-center gap-3 rounded-2xl border border-white/10 bg-[#1E1813]/85 p-3 text-left backdrop-blur-xl transition-transform hover:-translate-y-1 sm:left-6 md:-left-8 md:bottom-10"
            >
              <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-[#F2EDE6]">
                <Image src={imgOf(feature)!} alt={feature.name} fill sizes="64px" className="object-cover" />
              </span>
              <span className="min-w-0">
                <span className="block text-[9px] font-semibold uppercase tracking-[0.28em] text-[#C8A46B]">Pièce du moment</span>
                <span className="mt-1 block truncate font-serif text-[15px] capitalize text-[#F4EDE3]">{feature.name.toLowerCase()}</span>
                <span className="text-[13px] text-[#F4EDE3]/70">{formatPrice(feature.price)}</span>
              </span>
              <ArrowUpRight size={16} className="ml-auto shrink-0 text-[#C8A46B]" />
            </Link>
          )}
        </motion.div>
      </div>
    </section>
  )
}

/* ── 2. ARCHED CATEGORIES ──────────────────────────────────────────── */
export function LuxArches({ items }: { items: { title: string; sub: string; href: string; img?: string }[] }) {
  return (
    <section className="bg-[#FBF8F3] px-5 py-16 sm:px-10 md:py-24">
      <div className="mx-auto max-w-[1320px]">
        <motion.div {...fadeUp} className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.42em] text-[#9A7740]">Nos univers</p>
            <h2 className="mt-3 font-serif text-4xl text-[#1A1612] md:text-5xl">Choisissez votre éclat</h2>
          </div>
          <Link href="/products" className="group inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#1A1612]">
            Toute la boutique <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </motion.div>
        <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
          {items.map((c, i) => (
            <motion.div key={c.title} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.08 }} className={i === 2 ? "col-span-2 md:col-span-1" : ""}>
              <Link href={c.href} className="group block">
                <div className={`relative overflow-hidden rounded-t-[999px] rounded-b-[22px] bg-[#EFE7DB] ${i === 2 ? "aspect-[16/10] rounded-t-[22px] md:aspect-[3/4] md:rounded-t-[999px]" : "aspect-[3/4]"}`}>
                  {c.img && (
                    <Image src={c.img} alt={c.title} fill sizes="(max-width: 768px) 50vw, 33vw" className="object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.06]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#15110E]/75 via-[#15110E]/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-[#F4EDE3] sm:p-6">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-[#E3C892]">{c.sub}</p>
                    <h3 className="mt-1 flex items-center justify-between font-serif text-2xl sm:text-3xl">
                      {c.title} <ArrowUpRight size={20} className="opacity-70 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </h3>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── 3. EDITORIAL: l'art du détail ─────────────────────────────────── */
export function LuxEditorial({ img }: { img?: string }) {
  const points = [
    { n: "01", t: "Des pièces choisies", d: "Chaque bijou et chaque montre sont sélectionnés et vérifiés avant l'envoi." },
    { n: "02", t: "Un écrin pour offrir", d: "Livrée dans un emballage soigné, prête à être offerte — anniversaire, fiançailles ou simple plaisir." },
    { n: "03", t: "Vous payez à la réception", d: "Rien à payer en ligne : vous vérifiez votre colis et vous payez le livreur, partout au Maroc." },
  ]
  return (
    <section className="bg-white px-5 py-16 sm:px-10 md:py-28">
      <div className="mx-auto grid max-w-[1320px] items-center gap-12 md:grid-cols-2 md:gap-20">
        <motion.div {...fadeUp} className="relative">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] bg-[#EFE7DB]">
            {img && <Image src={img} alt="Détail d'un bijou Elarain" fill sizes="(max-width: 768px) 92vw, 600px" className="object-cover" />}
          </div>
          <div className="absolute -bottom-6 -right-2 hidden rounded-2xl bg-[#15110E] px-6 py-5 text-[#F4EDE3] shadow-2xl sm:block md:-right-8">
            <p className="font-serif text-4xl text-[#E3C892]">48h</p>
            <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-[#F4EDE3]/60">pour signaler un souci</p>
          </div>
        </motion.div>
        <motion.div {...fadeUp}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.42em] text-[#9A7740]">L&apos;art du détail</p>
          <h2 className="mt-3 font-serif text-4xl leading-tight text-[#1A1612] md:text-[52px]">
            La joaillerie n&apos;est pas un ornement,
            <span className="italic text-[#9A7740]"> c&apos;est le reflet d&apos;une âme.</span>
          </h2>
          <div className="mt-10 divide-y divide-[#1A1612]/10 border-y border-[#1A1612]/10">
            {points.map((p) => (
              <div key={p.n} className="flex gap-6 py-6">
                <span className="font-serif text-2xl text-[#C8A46B]">{p.n}</span>
                <div>
                  <h3 className="text-[15px] font-semibold text-[#1A1612]">{p.t}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#1A1612]/60">{p.d}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  )
}

/* ── 4. PACKS BAND ─────────────────────────────────────────────────── */
export function LuxPacksBand() {
  return (
    <section className="px-5 pb-16 sm:px-10 md:pb-24">
      <motion.div
        {...fadeUp}
        className="relative mx-auto max-w-[1320px] overflow-hidden rounded-[32px] bg-[#15110E] px-7 py-12 text-[#F4EDE3] sm:px-14 md:py-16"
      >
        <div className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full border border-[#C8A46B]/20" />
        <div className="pointer-events-none absolute -right-10 -top-10 size-[300px] rounded-full border border-[#C8A46B]/15" />
        <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.42em] text-[#C8A46B]">Coffrets & packs</p>
            <h2 className="mt-3 font-serif text-4xl leading-tight md:text-5xl">
              Le cadeau parfait, <span className="italic text-[#E3C892]">déjà composé.</span>
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#F4EDE3]/60">
              Montre, bracelet, collier : nos ensembles réunis dans un même écrin, à un prix plus doux que les pièces séparées.
            </p>
          </div>
          <Link
            href="/femme"
            className="group inline-flex shrink-0 items-center gap-3 self-start rounded-full bg-[#F4EDE3] px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#15110E] transition-transform hover:-translate-y-0.5 md:self-auto"
          >
            Voir les packs <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </motion.div>
    </section>
  )
}

/* ── 5. PROMISE ROW ────────────────────────────────────────────────── */
export function LuxPromise() {
  const items = [
    { i: Truck, t: "Livraison partout au Maroc", d: "24–48h à Casablanca, Rabat, Marrakech…" },
    { i: Wallet, t: "Paiement à la livraison", d: "Vous payez en main propre" },
    { i: ShieldCheck, t: "Échange sous 48h", d: "Si votre article arrive abîmé" },
    { i: Gem, t: "Qualité contrôlée", d: "Chaque pièce vérifiée avant l'envoi" },
  ]
  return (
    <section className="border-y border-[#1A1612]/8 bg-[#FBF8F3] px-5 py-10 sm:px-10">
      <div className="mx-auto grid max-w-[1320px] grid-cols-2 gap-6 md:grid-cols-4">
        {items.map(({ i: Icon, t, d }) => (
          <div key={t} className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full border border-[#C8A46B]/40 text-[#9A7740]">
              <Icon size={17} strokeWidth={1.6} />
            </span>
            <span>
              <span className="block text-[13px] font-semibold text-[#1A1612]">{t}</span>
              <span className="mt-0.5 block text-xs leading-snug text-[#1A1612]/55">{d}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ── HOME: the ONE "Femme" card (2026-12-01, Anoir: like Twins, but only Femme) ── */
export function LuxFemmeCard({ img }: { img: string }) {
  return (
    <section className="bg-[#FBF8F3] px-5 py-14 sm:px-10 md:py-24">
      <div className="mx-auto max-w-[1100px]">{/* no fade: the only way in must show even before scripts load */}
        <Link
          href="/femme"
          className="group relative block overflow-hidden rounded-[28px] border border-[#C8A46B]/30 bg-[#15110E] shadow-[0_40px_90px_-50px_rgba(21,17,14,.7)]"
        >
          <div className="relative aspect-[4/5] w-full sm:aspect-[16/9] lg:aspect-[16/8]">{/* 2026-12-03: taller on computers so Anoir's portrait photo isn't cut to a strip */}
            <Image
              src={img}
              alt="Elarain Femme — packs, montres et bijoux"
              fill
              sizes="(max-width: 768px) 92vw, 1100px"
              className="object-cover transition-transform [transition-duration:1400ms] ease-out group-hover:scale-[1.04]"
              style={{ objectPosition: "center 58%" }} /* wide desktop crop keeps the pendant + necklaces */
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#15110E]/90 via-[#15110E]/25 to-transparent md:bg-gradient-to-r md:from-[#15110E]/85 md:via-[#15110E]/35" />
            <div className="absolute inset-x-0 bottom-0 p-7 text-[#F4EDE3] md:inset-y-0 md:left-0 md:right-auto md:flex md:max-w-[460px] md:flex-col md:justify-center md:p-14">
              <p className="flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.42em] text-[#C8A46B]">
                <span className="h-px w-8 bg-[#C8A46B]/60" /> Collection
              </p>
              <h2 className="mt-4 font-serif text-5xl italic text-[#E3C892] md:text-7xl">Femme</h2>
              <p className="mt-3 text-[13px] uppercase tracking-[0.22em] text-[#F4EDE3]/70">Packs · Montres · Bijoux</p>
              <span className="mt-7 inline-flex w-fit items-center gap-3 rounded-full bg-gradient-to-r from-[#E9D2A0] via-[#C8A46B] to-[#A9844A] px-7 py-3.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#1A140C] transition-transform group-hover:-translate-y-0.5">
                Découvrir <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </div>
        </Link>
      </div>
    </section>
  )
}
