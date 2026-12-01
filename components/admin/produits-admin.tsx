'use client'
/* Dashboard "Produits" (2026-12-01, Anoir: "make the admin the same structure as the shop"): the same stone-cut bar as
   the shop's Femme page (Packs · Montres · Bijoux), then the editor of the chosen one. Packs = the shop packs list,
   Montres + Bijoux = the catalog list (both on the VPS). The chosen stone is kept in the address (?cat=montres). */
import { useEffect, useState } from 'react'
import { PacksEditor, type Section } from '@/components/admin/packs-editor'
import type { Product } from '@/data/products'

type Key = 'packs' | Section
const STONES: { key: Key; title: string; cats: string[] }[] = [
  { key: 'packs', title: 'Packs', cats: [] },
  { key: 'montres', title: 'Montres', cats: ['watch'] },
  { key: 'bijoux', title: 'Bijoux', cats: ['bracelet', 'collier', 'bague', 'boucles', 'parure', 'accessoire'] },
]
const GEM = 'polygon(28% 0, 72% 0, 100% 28%, 100% 72%, 72% 100%, 28% 100%, 0 72%, 0 28%)'
const GOLD = 'linear-gradient(135deg,#F3E2B8 0%,#C8A46B 45%,#8E6B35 70%,#E9D2A0 100%)'
const photoOf = (p: Product) => p.image || p.variants?.[0]?.image || ''

export function ProduitsAdmin() {
  const [tab, setTab] = useState<Key>('packs')
  const [ready, setReady] = useState(false) // the stone from the address is read first (no double loading)
  const [dirty, setDirty] = useState(false)
  const [info, setInfo] = useState<Record<Key, { img: string; count: number }>>({
    packs: { img: '', count: 0 }, montres: { img: '', count: 0 }, bijoux: { img: '', count: 0 },
  })

  // the stone from the address (?cat=montres), so a reload keeps it
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get('cat')
    if (c === 'montres' || c === 'bijoux') setTab(c)
    setReady(true)
  }, [])

  // photo + number of products of each stone (in stock first); again after every save
  function loadInfo() {
    const pick = (list: Product[]) => {
      const shown = list.filter((p) => p.inStock !== false)
      return { img: photoOf(shown.find(photoOf) ?? list.find(photoOf) ?? ({} as Product)), count: list.length }
    }
    Promise.all([
      fetch('/api/admin/packs', { cache: 'no-store' }).then((r) => r.json()).catch(() => null),
      fetch('/api/admin/catalog', { cache: 'no-store' }).then((r) => r.json()).catch(() => null),
    ]).then(([pk, ct]) => {
      const packs: Product[] = Array.isArray(pk?.packs) ? pk.packs : []
      const cat: Product[] = Array.isArray(ct?.products) ? ct.products : []
      const of = (k: Key) => cat.filter((p) => STONES.find((s) => s.key === k)!.cats.includes((p.category ?? '').toLowerCase()))
      setInfo({ packs: pick(packs), montres: pick(of('montres')), bijoux: pick(of('bijoux')) })
    })
  }
  useEffect(loadInfo, [])

  function choose(k: Key) {
    if (k === tab) return
    if (dirty && !confirm('Vous avez des changements non enregistrés. Les abandonner ?')) return
    setDirty(false)
    setTab(k)
    try {
      const u = new URL(window.location.href)
      if (k === 'packs') u.searchParams.delete('cat')
      else u.searchParams.set('cat', k)
      history.replaceState(null, '', u.toString())
    } catch {}
  }

  return (
    <div>
      <div className="mx-auto max-w-6xl">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Produits</h1>
        <p className="mt-1 text-sm text-gray-500">Choisissez une pierre, puis ajoutez ou changez les produits.</p>
        <nav aria-label="Catégories" className="-mx-4 mt-5 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <ul className="flex w-max gap-5 pb-2 pt-4 sm:gap-8">
            {STONES.map((s) => {
              const on = s.key === tab
              const img = info[s.key].img
              return (
                <li key={s.key}>
                  <button
                    type="button"
                    onClick={() => choose(s.key)}
                    aria-pressed={on}
                    className="group flex w-[84px] flex-col items-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9A7740]"
                  >
                    <span className={`relative ${on ? 'drop-shadow-[0_10px_14px_rgba(154,119,64,.45)]' : ''}`}>
                      <span aria-hidden className={`absolute -top-4 left-1/2 -translate-x-1/2 text-[13px] leading-none text-[#C8A46B] transition-opacity ${on ? 'opacity-100' : 'opacity-0'}`}>✦</span>
                      <span
                        className={`relative block size-[74px] p-[3px] transition-transform ${on ? 'scale-105' : 'group-hover:scale-[1.04]'}`}
                        style={{ clipPath: GEM, background: on ? GOLD : '#E3D8C8' }}
                      >
                        <span className="relative block size-full overflow-hidden bg-[#15110E]" style={{ clipPath: GEM }}>
                          {img ? (
                            <img src={img} alt="" className="absolute inset-0 size-full object-cover" />
                          ) : (
                            <span className="grid size-full place-items-center font-serif text-xl italic text-[#E3C892]">E</span>
                          )}
                          <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,.38)_0%,transparent_34%,transparent_64%,rgba(255,255,255,.16)_100%)]" />
                        </span>
                      </span>
                    </span>
                    <span className={`mt-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] ${on ? 'text-gray-900' : 'text-gray-500'}`}>{s.title}</span>
                    <span className="text-[11px] text-[#7A5C2E]">{info[s.key].count || '—'}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
      <div className="mt-4">
        {!ready ? null : tab === 'packs' ? (
          <PacksEditor key="packs" mode="shop" embedded onDirty={setDirty} onSaved={loadInfo} />
        ) : (
          <PacksEditor key={tab} mode="catalog" section={tab} embedded onDirty={setDirty} onSaved={loadInfo} />
        )}
      </div>
    </div>
  )
}
