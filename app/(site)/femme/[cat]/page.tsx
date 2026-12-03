import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { FemmeShop } from "@/components/lux/femme-shop"
import { femmeCircles, femmeData } from "@/lib/femme"
import { stoneLead } from "@/lib/femme-stones"

// /femme/montres, /femme/bijoux and the extra stones Anoir adds in the dashboard (/femme/<key>, 2026-12-03).
// (/femme/packs -> /femme and old /watches -> /femme/montres: next.config.js)
export const revalidate = 300
// dynamicParams stays true (default): with false, Next 14 answered 404 for /femme/montres + /femme/bijoux after a
// dashboard save called revalidatePath("/femme/[cat]") (found in the local test 2026-12-01), and extra stones are only
// known at run time. Unknown words still give a 404 through the notFound() below.
export function generateStaticParams() {
  return [{ cat: "montres" }, { cat: "bijoux" }]
}

const META: Record<string, { title: string; description: string }> = {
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
}
// own keys only: `"constructor" in META` is true too and gave a 500 (reviewer 2026-12-01)
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k)

export async function generateMetadata({ params }: { params: { cat: string } }): Promise<Metadata> {
  const d = params.cat !== "packs" ? await femmeData() : undefined
  const st = d?.stones.find((s) => s.key === params.cat)
  if (!d || !st) return {}
  const empty = !(d.lists[st.key]?.length) // an extra stone with no product yet: hidden from the bar, not for Google either
  const m = own(META, st.key)
    ? META[st.key]!
    : {
        title: `${st.title} Femme au Maroc — Prix & Livraison Rapide`, // the layout adds "| Elarain Jewelry"
        description: `${st.title} femme au Maroc à petit prix${st.lead ? ` : ${st.lead}` : ""}. Livraison 24-48h partout au Maroc, paiement à la livraison.`.slice(0, 300),
      }
  const url = `/femme/${st.key}`
  return {
    title: m.title,
    description: m.description,
    alternates: { canonical: url },
    openGraph: { title: `${m.title} | Elarain Jewelry`, description: m.description, url },
    ...(empty ? { robots: { index: false } } : {}),
  }
}

export default async function FemmeCategoryPage({ params }: { params: { cat: string } }) {
  if (params.cat === "packs") notFound()
  const d = await femmeData()
  const st = d.stones.find((s) => s.key === params.cat)
  if (!st) notFound()
  return <FemmeShop active={st.key} title={st.title} lead={stoneLead(st)} circles={femmeCircles(d)} products={d.lists[st.key] ?? []} />
}
