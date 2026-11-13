import { PacksEditor } from '@/components/admin/packs-editor'

// Shop packs: prices, stock, photos. Does not change the Facebook ad pages (those are at /anoir/offres).
export default function PacksAdminPage() {
  return <PacksEditor mode="shop" />
}
