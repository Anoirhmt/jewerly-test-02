/* Women's shop — "Facettes" (2026-12-01, Anoir chose idea 1 of 4 on the test page).
   As easy as the round circles he likes (Mesbah, Twins), but each category photo is cut like a precious stone
   (emerald / octagon cut) with a gold edge, a facet light, and a gold ✦ above the chosen one.
   Each stone is a real link (/femme = Packs, /femme/montres, /femme/bijoux): back, refresh, sharing and Google
   just work. Only the chosen category's products are shown under the bar. */
import Image from "next/image"
import Link from "next/link"
import { PackCard } from "@/components/pack-card"
import { ProductCard } from "@/components/product-card"
import type { Product } from "@/data/products"
import type { FemmeCircle, FemmeKey } from "@/lib/femme"

const LEAD: Record<FemmeKey, string> = {
  packs: "Montre, bijoux et coffret réunis — le cadeau parfait, prêt à offrir.",
  montres: "Des montres femme dorées, argentées ou avec strass, pour chaque style.",
  bijoux: "Bracelets et colliers pour sublimer chaque tenue.",
}

// emerald cut: an octagon with cut corners
const GEM = "polygon(28% 0, 72% 0, 100% 28%, 100% 72%, 72% 100%, 28% 100%, 0 72%, 0 28%)"
const GOLD = "linear-gradient(135deg,#F3E2B8 0%,#C8A46B 45%,#8E6B35 70%,#E9D2A0 100%)"

export function FemmeShop({ active, circles, products }: { active: FemmeKey; circles: FemmeCircle[]; products: Product[] }) {
  const cur = circles.find((c) => c.key === active)!
  return (
    <main className="min-h-screen bg-[#FBF8F3] pb-24 pt-24 md:pt-32">
      <header className="mx-auto max-w-[1320px] px-5 text-center sm:px-10">
        <p className="text-[10px] font-semibold uppercase tracking-[0.42em] text-[#9A7740]">Elarain · Collection</p>
        <p className="mt-2 font-serif text-4xl italic text-[#9A7740] md:mt-3 md:text-6xl">Femme</p>
      </header>

      {/* the stone bar (scrolls sideways inside its own box if a phone is too narrow) */}
      <nav aria-label="Catégories" className="mt-7 overflow-x-auto md:mt-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <ul className="mx-auto flex w-max gap-5 px-5 pb-2 pt-4 sm:gap-10">
          {circles.map((c) => {
            const on = c.key === active
            return (
              <li key={c.key}>
                <Link
                  href={c.href}
                  scroll={false}
                  aria-current={on ? "page" : undefined}
                  className="group flex w-[92px] flex-col items-center rounded-lg text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9A7740] sm:w-[116px]"
                >
                  {/* the glow sits on this wrapper: a shadow on the clipped stone itself would be cut off */}
                  <span className={`relative transition-[filter] duration-300 ${on ? "drop-shadow-[0_12px_16px_rgba(154,119,64,.45)]" : ""}`}>
                    {/* gold sparkle above the chosen stone */}
                    <span
                      aria-hidden
                      className={`absolute -top-4 left-1/2 -translate-x-1/2 text-[14px] leading-none text-[#C8A46B] transition-all duration-500 ${
                        on ? "scale-100 opacity-100" : "scale-50 opacity-0"
                      }`}
                    >
                      ✦
                    </span>
                    {/* the gold (or champagne) edge = the stone clipped twice */}
                    <span
                      className={`relative block size-[84px] p-[3px] transition-transform duration-300 sm:size-[104px] ${
                        on ? "scale-105" : "group-hover:scale-[1.04]"
                      }`}
                      style={{ clipPath: GEM, background: on ? GOLD : "#E3D8C8" }}
                    >
                      <span className="relative block size-full overflow-hidden bg-[#15110E]" style={{ clipPath: GEM }}>
                        {c.img ? (
                          <Image src={c.img} alt="" fill sizes="104px" className="object-cover" />
                        ) : (
                          <span className="grid size-full place-items-center font-serif text-2xl italic text-[#E3C892]">E</span>
                        )}
                        {/* facet light: a soft shine across the stone */}
                        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,.38)_0%,transparent_34%,transparent_64%,rgba(255,255,255,.16)_100%)]" />
                        {!on && <span className="pointer-events-none absolute inset-0 bg-[#FBF8F3]/15" />}
                      </span>
                    </span>
                  </span>
                  <span
                    className={`mt-3 text-[10px] font-semibold uppercase tracking-[0.2em] sm:text-[11px] ${
                      on ? "text-[#1A1612]" : "text-[#1A1612]/70"
                    }`}
                  >
                    {c.title}
                  </span>
                  <span className="mt-0.5 text-[10px] font-medium text-[#7A5C2E]">
                    {c.count === 0 ? "Bientôt" : `${c.count} ${c.count > 1 ? "pièces" : "pièce"}`}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <section className="mx-auto mt-8 max-w-[1320px] px-3 sm:px-6 md:mt-14 md:px-10">
        <div className="mb-6 px-2 md:mb-10">
          {/* the category is the page's main title (each address has its own H1 for Google) */}
          <h1 className="font-serif text-3xl text-[#1A1612] md:text-4xl">
            {cur.title} <span className="sr-only">femme</span>
          </h1>
          <p className="mt-2 max-w-md text-[14px] text-[#1A1612]/60">{LEAD[active]}</p>
        </div>
        {products.length === 0 ? (
          <div className="rounded-[24px] border border-[#C8A46B]/25 bg-white px-6 py-16 text-center">
            <p className="font-serif text-2xl text-[#1A1612]">Bientôt disponible</p>
            <p className="mt-2 text-[14px] text-[#1A1612]/55">Cette collection arrive très vite.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-6 lg:gap-8 xl:grid-cols-4">
            {products.map((p) =>
              active === "packs" ? <PackCard key={p.id} product={p} /> : <ProductCard key={p.id} product={p} />,
            )}
          </div>
        )}
      </section>
    </main>
  )
}
