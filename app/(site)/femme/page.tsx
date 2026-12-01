import type { Metadata } from "next"
import { FemmeShop } from "@/components/lux/femme-shop"
import { femmeCircles, femmeLists } from "@/lib/femme"

// /femme = the first category (Packs). Old /packs and /femme/packs redirect here (next.config.js).
export const revalidate = 300

const description =
  "Packs cadeau femme au Maroc : montre, bracelet, collier et accessoires réunis dans un coffret à petit prix. Idéal pour un anniversaire. Livraison 24-48h, paiement à la livraison."

export const metadata: Metadata = {
  title: "Femme — Packs Cadeau Montre + Bijoux au Maroc",
  description,
  keywords: ["pack cadeau femme", "coffret cadeau femme maroc", "cadeau femme maroc", "idée cadeau femme", "pack montre bijoux"],
  alternates: { canonical: "/femme" },
  openGraph: { title: "Femme — Packs Cadeau Montre + Bijoux au Maroc | Elarain Jewelry", description, url: "/femme" },
}

export default async function FemmePage() {
  const lists = await femmeLists()
  return <FemmeShop active="packs" circles={femmeCircles(lists)} products={lists.packs} />
}
