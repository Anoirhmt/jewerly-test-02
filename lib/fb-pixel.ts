// Facebook (Meta) Pixel "elarain" (Events Manager, ad account 1330771028655359). A Pixel ID isn't
// secret — it is visible in every page that loads it. NEXT_PUBLIC_FB_PIXEL_ID in Vercel overrides it.
// Pixel IDs are digits only; anything else is dropped so it can't end up inside the script.
export const FB_PIXEL_ID = (process.env.NEXT_PUBLIC_FB_PIXEL_ID || "1627217049185266").replace(/\D/g, "")

type Fbq = (...args: unknown[]) => void

export function track(event: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined") return
  const fbq = (window as unknown as { fbq?: Fbq }).fbq
  if (fbq) fbq("track", event, params)
}
