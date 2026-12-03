// Femme page category "stones" — the part both the dashboard (browser) and the shop pages use (no server code here,
// so the dashboard bundle doesn't pull in the packs lists). Server side: lib/femme-stones.ts.
export const BUILTIN_KEYS = ["packs", "montres", "bijoux"] as const
export type BuiltinKey = (typeof BUILTIN_KEYS)[number]
export type Stone = { key: string; title: string; img: string; lead: string }

export const DEFAULT_LEAD: Record<BuiltinKey, string> = {
  packs: "Montre, bijoux et coffret réunis — le cadeau parfait, prêt à offrir.",
  montres: "Des montres femme dorées, argentées ou avec strass, pour chaque style.",
  bijoux: "Bracelets et colliers pour sublimer chaque tenue.",
}
// Packs + Montres circle photos (2026-12-03, Anoir): crops of his old home cards (public/Yourtext.png,
// "Yourtext (1).png") without their text. Used until another photo is chosen in the dashboard.
export const DEFAULT_STONES: Stone[] = [
  { key: "packs", title: "Packs", img: "/femme-packs.webp", lead: "" },
  { key: "montres", title: "Montres", img: "/femme-montres.webp", lead: "" },
  { key: "bijoux", title: "Bijoux", img: "", lead: "" },
]
export const STONE_KEY_RE = /^[a-z][a-z0-9-]{1,29}$/
export const isBuiltin = (k: string): k is BuiltinKey => (BUILTIN_KEYS as readonly string[]).includes(k)
export const stoneHref = (key: string) => (key === "packs" ? "/femme" : `/femme/${key}`)
export const stoneLead = (s: Stone) => s.lead || (isBuiltin(s.key) ? DEFAULT_LEAD[s.key] : "")

/** Same rules as the VPS: a bad list from the server falls back to the built-in stones. */
export function cleanStones(list: unknown): Stone[] {
  if (!Array.isArray(list)) return DEFAULT_STONES
  const out: Stone[] = []
  const seen = new Set<string>()
  for (const s of list) {
    if (!s || typeof s !== "object") continue
    const o = s as Record<string, unknown>
    const key = typeof o.key === "string" ? o.key : ""
    const title = typeof o.title === "string" ? o.title.trim() : ""
    if (!STONE_KEY_RE.test(key) || seen.has(key) || !title) continue
    seen.add(key)
    const img = typeof o.img === "string" && o.img.startsWith("/") && !o.img.startsWith("//") ? o.img : ""
    out.push({ key, title: title.slice(0, 30), img, lead: typeof o.lead === "string" ? o.lead.slice(0, 200) : "" })
  }
  for (const b of DEFAULT_STONES) if (!seen.has(b.key)) out.push(b) // built-ins can never disappear
  return out
}

