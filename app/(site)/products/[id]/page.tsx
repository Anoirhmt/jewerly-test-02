import { ProductDetails } from "@/components/product-details"
import { RelatedProducts } from "@/components/related-products"
import { products } from "@/data/products"
import { BIJOUX_CATS, getCatalog } from "@/lib/catalog"
import { getPacks } from "@/lib/packs"
import { getStones } from "@/lib/femme-stones"
import { stoneOf } from "@/lib/femme"
import { notFound } from "next/navigation"
import { SpecialPackForm } from "@/components/special-pack-form"
import type { Metadata } from "next"

const SITE_URL = "https://www.elarain.store"

// packs (VPS packs list) + catalog (VPS montres/bijoux list, edited at /anoir/packs ("Produits")). Ids never overlap: the VPS
// refuses a save that would reuse an id of the other list.
// A catalog product in an extra Femme stone (2026-12-03) shows that stone's name as its little category word
// (stoneTitle, also used for its Google title) and its related products come from the same stone.
async function allProducts() {
  const [packsProducts, catalogRaw, stones] = await Promise.all([getPacks(), getCatalog(), getStones()])
  const catalog = catalogRaw.map((p) => {
    const st = stoneOf(p, stones)
    return st ? { ...p, category: st.title, stoneKey: st.key, stoneTitle: st.title } : p
  })
  return { packsProducts, catalog, merged: [...catalog, ...packsProducts, ...products].filter(p => p.name) }
}

function absolute(url?: string) {
  if (!url) return undefined
  return url.startsWith("http") ? url : `${SITE_URL}${url}`
}

// Category word Google should see next to the product name
function kind(p: any): string {
  if (p.stoneTitle) return `${p.stoneTitle} femme`
  if (p.isPack || p.category === "pack") return "Pack cadeau femme"
  if (p.category === "watch") return "Montre femme"
  if (p.category === "bracelet") return "Bracelet femme"
  if (p.category === "collier") return "Collier femme"
  return "Bijou femme"
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { merged } = await allProducts()
  const p: any = merged.find((x) => x.id.toString() === params.id)
  if (!p) return {}
  const title = { absolute: `${p.name} — ${kind(p)} ${p.price} DH | Elarain Jewelry` }
  const description = `${kind(p)} ${p.name} à ${p.price} DH chez Elarain Jewelry. Livraison 24-48h partout au Maroc (Rabat, Casablanca, Marrakech...), paiement à la livraison.`
  const image = absolute(p.image ?? p.variants?.[0]?.image)
  return {
    title,
    description,
    alternates: { canonical: `/products/${p.id}` },
    openGraph: { title: title.absolute, description, url: `/products/${p.id}`, images: image ? [{ url: image }] : undefined },
  }
}

interface ProductPageProps {
  params: {
    id: string
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const idParam = params.id
  const { packsProducts, catalog, merged: mergedProducts } = await allProducts()

  let product: any | undefined = mergedProducts.find((p) => p.id.toString() === idParam)
  let relatedProductsSource: any[] = mergedProducts

  if (product) {
    // related = same family (packs / bijoux / montres), only products shown in the shop
    const family = (p: any) =>
      packsProducts.some((x) => x.id === p.id) ? "pack" : p.stoneKey ? `stone:${p.stoneKey}` : BIJOUX_CATS.includes(String(p.category ?? "").toLowerCase()) ? "bijou" : "montre"
    const mine = family(product)
    relatedProductsSource = (mine === "pack" ? packsProducts : catalog).filter(
      (p) => p.name && p.inStock !== false && family(p) === mine,
    )
  }

  if (!product) {
    notFound()
  }

  const image = absolute(product.image ?? product.variants?.[0]?.image)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description && product.description.length > 12 ? product.description : `${kind(product)} ${product.name}`,
    image: image ? [image] : undefined,
    category: kind(product),
    sku: String(product.id),
    brand: { "@type": "Brand", name: "Elarain Jewelry" },
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/products/${product.id}`,
      priceCurrency: "MAD",
      price: product.price,
      availability: product.inStock === false ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: "Elarain Jewelry" },
    },
  }

  return (
    <div className="bg-white min-h-screen pt-16 md:pt-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="w-full px-6">
        <ProductDetails product={product} ownForm={product.id === 211} />
        {product.id === 211 ? (
          <SpecialPackForm product={product} />
        ) : (
          <RelatedProducts currentProductId={product.id} products={relatedProductsSource} />
        )}
      </div>
    </div>
  )
}
