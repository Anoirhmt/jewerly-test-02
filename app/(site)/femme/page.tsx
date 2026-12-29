import type { Metadata } from "next"
import { FemmeShop } from "@/components/lux/femme-shop"
import { femmeCircles, femmeData } from "@/lib/femme"
import { stoneLead } from "@/lib/femme-stones"

// /femme = the first category (Packs). Old /packs and /femme/packs redirect here (next.config.js).
export const revalidate = 300

const description =
  "Packs cadeau femme au Maroc : montre, bracelet, collier et accessoires réunis dans un coffret à petit prix. Idéal pour un anniversaire. Livraison 24-48h, paiement à la livraison."

export const metadata: Metadata = {
  title: "Femme — Packs Cadeau Montre + Bijoux au Maroc",
  description,
  keywords: ["pack cadeau femme", "coffret cadeau femme maroc", "cadeau femme maroc", "idée cadeau femme", "pack montre bijoux"],
  alternates: { canonical: "/femme" },
  // Link preview (Instagram / WhatsApp / Facebook — e.g. the welcome message's link): Anoir's Elarain drawing,
  // 1200×630 with the drawing centred so a cropped card still shows it whole. Without `images` here, this page's
  // openGraph replaces the site one and the apps fall back to the cut logo.
  openGraph: {
    title: "Femme — Packs Cadeau Montre + Bijoux au Maroc | Elarain Jewelry",
    description,
    url: "/femme",
    siteName: "Elarain Jewelry",
    locale: "fr_MA",
    type: "website",
    images: [{ url: "/og-femme.jpg", width: 1200, height: 630, alt: "Elarain — bijoux et montres femme au Maroc" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Femme — Packs Cadeau Montre + Bijoux au Maroc | Elarain Jewelry",
    description,
    images: ["/og-femme.jpg"],
  },
}

export default async function FemmePage() {
  const d = await femmeData()
  const st = d.stones.find((x) => x.key === "packs")!
  return <FemmeShop active="packs" title={st.title} lead={stoneLead(st)} circles={femmeCircles(d)} products={d.lists.packs ?? []} />
}
