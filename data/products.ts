export interface Product {
  id: number
  name: string
  // Arabic title for the Facebook ad pages (/offre); optional.
  titleAr?: string
  description: string
  price: number
  originalPrice?: number
  image?: string
  hoverImage?: string
  category: string
  material?: string
  gemstone?: string
  rating: number
  reviews: number
  inStock: boolean
  isPack?: boolean
  isBestSeller?: boolean
  // "Livraison gratuite" switched on in the dashboard (only a real true counts). The checkout never trusts this
  // value from the cart: it asks /api/free-ship (live lists) instead.
  freeShip?: boolean
  packContents?: string[]
  // New: optional color/image variants for the same product
  variants?: {
    color: string
    image: string
    inStock?: boolean
  }[]
}

export const products: Product[] = []
