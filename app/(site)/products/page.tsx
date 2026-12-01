import { ProductsSearch } from "@/components/products-search"
import { femmeLists } from "@/lib/femme"

// Search results + the bijoux list. Same lists as the shop (/femme): dashboard packs + catalog, "Masqué" hidden.
export default async function ProductsPage({ searchParams }: { searchParams?: { search?: string; page?: string } }) {
  const { packs, montres, bijoux } = await femmeLists()
  return <ProductsSearch searchParams={searchParams} bijoux={bijoux} everything={[...packs, ...montres, ...bijoux]} />
}
