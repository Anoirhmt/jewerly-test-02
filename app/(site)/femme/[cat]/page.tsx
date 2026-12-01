import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { FemmeShop } from "@/components/lux/femme-shop"
import { femmeCircles, femmeLists } from "@/lib/femme"

// /femme/montres and /femme/bijoux. (/femme/packs -> /femme and old /watches -> /femme/montres: next.config.js)
export const revalidate = 300
// dynamicParams stays true (default): with false, Next 14 answered 404 for /femme/montres + /femme/bijoux after a
// dashboard save called revalidatePath("/femme/[cat]") (found in the local test 2026-12-01). Unknown words still
// give a 404 through the notFound() below.
export function generateStaticParams() {
  return [{ cat: "montres" }, { cat: "bijoux" }]
}

const META = {
  montres: {
    title: "Montres Femme au Maroc — Prix & Livraison Rapide",
    description:
      "Montres femme élégantes au Maroc : montres dorées, argentées et avec strass à petit prix. Livraison 24-48h à Rabat, Casablanca, Marrakech et partout au Maroc. Paiement à la livraison.",
  },
  bijoux: {
    title: "Bijoux Femme au Maroc — Bracelets & Colliers",
    description:
      "Bracelets et colliers femme au Maroc à petit prix. Livraison 24-48h à Rabat, Casablanca, Marrakech et partout au Maroc. Paiement à la livraison.",
  },
} as const

type Cat = keyof typeof META
// own keys only: `"constructor" in META` is true too and gave a 500 (reviewer 2026-12-01)
const isCat = (c: string): c is Cat => Object.prototype.hasOwnProperty.call(META, c)

export function generateMetadata({ params }: { params: { cat: string } }): Metadata {
  if (!isCat(params.cat)) return {}
  const m = META[params.cat]
  const url = `/femme/${params.cat}`
  return {
    title: m.title,
    description: m.description,
    alternates: { canonical: url },
    openGraph: { title: `${m.title} | Elarain Jewelry`, description: m.description, url },
  }
}

export default async function FemmeCategoryPage({ params }: { params: { cat: string } }) {
  if (!isCat(params.cat)) notFound()
  const cat = params.cat
  const lists = await femmeLists()
  return <FemmeShop active={cat} circles={femmeCircles(lists)} products={lists[cat]} />
}
