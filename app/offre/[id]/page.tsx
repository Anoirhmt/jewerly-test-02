import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Tajawal } from "next/font/google"
import { getOffres } from "@/lib/packs"
import { PackLanding } from "@/components/offre/pack-landing"
import { LumiereLanding } from "@/components/offre/lumiere-landing"
import { FbPixelScript } from "@/components/offre/fb-pixel-script"
import { deliveryFeeOf, packTitles } from "@/components/offre/shared"

// One hidden landing page per pack for Facebook ads: elarain.store/offre/211 (not in the menu, not on Google).

const tajawal = Tajawal({ subsets: ["arabic", "latin"], weight: ["400", "500", "700", "800"], display: "swap" })

const livePacks = async () => (await getOffres()).filter((p) => p.inStock && p.name)
const findPack = async (id: string) => (await livePacks()).find((p) => String(p.id) === id)

// Packs added in the dashboard get their page on first visit; prices refresh within 5 minutes
// (immediately after saving in the dashboard).
export const revalidate = 300

export async function generateStaticParams() {
  return (await livePacks()).map((p) => ({ id: String(p.id) }))
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const p = await findPack(params.id)
  if (!p) return {}
  const t = packTitles(p)
  const title = `${t.fr} — ${p.price} DH · Elarain Jewelry`
  // "absolute" so the site layout doesn't append "| Elarain Jewelry" a second time.
  const fee = deliveryFeeOf(p)
  const delivery = fee ? `Livraison ${fee} DH partout au Maroc` : "Livraison gratuite partout au Maroc"
  const description = `${t.ar} · ${delivery}, paiement à la livraison.`
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false },
    alternates: { canonical: null },
    openGraph: { title, description, images: p.image ? [{ url: p.image }] : [] },
  }
}

export default async function Page({ params }: { params: { id: string } }) {
  const pack = await findPack(params.id)
  if (!pack) notFound()
  return (
    <>
      <FbPixelScript />
      {pack.landing === "lumiere" ? (
        <LumiereLanding pack={pack} arabicFont={tajawal.className} />
      ) : (
        <PackLanding pack={pack} arabicFont={tajawal.className} />
      )}
    </>
  )
}
