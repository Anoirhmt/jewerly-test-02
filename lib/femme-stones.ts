import { PACKS_VPS } from "@/lib/packs"

// The Femme page's category "stones" (2026-12-03, Anoir: "control of the circle page from the admin — add a new one,
// change the round photo"). Order, name, photo and short text are edited at /anoir/packs ("Produits") and stored on the
// VPS (/root/waha_bot/femme_stones.json, GET /api/femme-stones). Built-in stones packs / montres / bijoux always exist;
// extra stones hold catalog products whose field `stone` is their key.
export * from "@/lib/femme-stones-shared"
import { DEFAULT_STONES, cleanStones, type Stone } from "@/lib/femme-stones-shared"
export const STONES_TAG = "femme-stones"

export type StonesAnswer = { stones: Stone[] | null; version: string }
/** The VPS answer; undefined = no answer. stones null = femme_stones.json doesn't exist yet. */
export async function fetchVpsStones(init?: RequestInit): Promise<StonesAnswer | undefined> {
  try {
    const r = await fetch(`${PACKS_VPS}/api/femme-stones`, { signal: AbortSignal.timeout(5000), ...init })
    if (!r.ok) return undefined
    const d = (await r.json()) as { stones?: unknown; version?: unknown }
    return { stones: Array.isArray(d.stones) ? cleanStones(d.stones) : null, version: String(d.version ?? "") }
  } catch {
    return undefined
  }
}

// Cached for 5 minutes; saving in the dashboard clears the cache right away.
export async function getStones(): Promise<Stone[]> {
  const d = await fetchVpsStones({ next: { tags: [STONES_TAG], revalidate: 300 } })
  return d?.stones ?? DEFAULT_STONES
}
