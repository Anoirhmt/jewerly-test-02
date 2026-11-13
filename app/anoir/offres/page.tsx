import { PacksEditor } from '@/components/admin/packs-editor'

// Facebook ad offers (elarain.store/offre): their own prices and photos, separate from the shop packs.
export default function OffresAdminPage() {
  return <PacksEditor mode="offres" />
}
