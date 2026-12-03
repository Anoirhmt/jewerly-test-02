import { ProductsSearch } from "@/components/products-search"
import { allShown, femmeData } from "@/lib/femme"

// Search results + the bijoux list. Same lists as the shop (/femme): dashboard packs + catalog, "Masqué" hidden.
export default async function ProductsPage({ searchParams }: { searchParams?: { search?: string; page?: string } }) {
  const d = await femmeData()
  // everything = every stone of the Femme page, extra stones included (2026-12-03)
  return <ProductsSearch searchParams={searchParams} bijoux={d.lists.bijoux ?? []} everything={allShown(d)} />
}
