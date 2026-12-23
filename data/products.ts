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
  // Ad offers (/offre) only. Delivery fee in DH added once per order (missing or 0 = free delivery).
  deliveryFee?: number
  // Ad offers only: page style ("lumiere" = the premium video page) and an optional 9:16 video URL.
  landing?: "lumiere"
  video?: string
  // New: optional color/image variants for the same product
  variants?: {
    color: string
    image: string
    inStock?: boolean
  }[]
}

export const products: Product[] = []
