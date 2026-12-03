'use client'
/* Dashboard "Produits" (2026-12-01, Anoir: "make the admin the same structure as the shop"): the same stone-cut bar as
   the shop's Femme page, then the editor of the chosen stone. Packs = the shop packs list, the other stones = the
   catalog list (both on the VPS). The chosen stone is kept in the address (?cat=montres).
   2026-12-03 (Anoir: "control of the circle page — add a new one, change the round photo"): the stones themselves are
   edited here too — name, short text, photo, place, and NEW stones (« + Nouvelle catégorie »). Stored on the VPS
   (femme_stones.json via /api/admin/femme-stones); each change is saved at once, one after the other. */
import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react'
import { PacksEditor, PhotoPicker } from '@/components/admin/packs-editor'
import type { Product } from '@/data/products'
import { DEFAULT_STONES, STONE_KEY_RE, type Stone, isBuiltin } from '@/lib/femme-stones-shared'

type P = Product & { stone?: string }
const GEM = 'polygon(28% 0, 72% 0, 100% 28%, 100% 72%, 72% 100%, 28% 100%, 0 72%, 0 28%)'
const GOLD = 'linear-gradient(135deg,#F3E2B8 0%,#C8A46B 45%,#8E6B35 70%,#E9D2A0 100%)'
const BIJOUX_CATS = ['bracelet', 'collier', 'bague', 'boucles', 'parure', 'accessoire']
const photoOf = (p: Product) => p.image || p.variants?.[0]?.image || ''
const MAX_STONES = 12

const ERR: Record<string, string> = {
  changed: "Quelqu'un a changé les catégories entre-temps (autre téléphone ou onglet). La liste a été rechargée : refaites votre changement.",
  'stone-has-products': "Cette catégorie a encore des produits. Mettez-les d'abord dans une autre catégorie (ou supprimez-les), puis réessayez.",
  unauthorized: 'Session expirée : reconnectez-vous sur elarain.store/anoir, puis réessayez.',
  vps: 'Le serveur ne répond pas. Réessayez.',
  'invalid:title': 'Le nom doit avoir entre 1 et 30 lettres.',
  'invalid:lead': 'Le petit texte est trop long (200 lettres maximum).',
  'invalid:img': "Cette photo n'est pas acceptée. Choisissez-en une autre.",
  'invalid:count': `Maximum ${MAX_STONES} catégories.`,
}
const errText = (e?: string) => (e && ERR[e]) || 'Pas enregistré. Réessayez.'

// The address of a new stone (/femme/<key>) is made once from its name and never changes after.
function makeKey(name: string, taken: string[]) {
  const base = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24)
    .replace(/-+$/, '')
  const ok = (k: string) => STONE_KEY_RE.test(k) && !isBuiltin(k) && !taken.includes(k)
  if (ok(base)) return base
  for (let i = 2; i < 50; i++) if (ok(`${base}-${i}`)) return `${base}-${i}`
  let k = ''
  do k = `cat-${Math.random().toString(36).slice(2, 6)}`
  while (!ok(k))
  return k
}

export function ProduitsAdmin() {
  const [tab, setTab] = useState<string>('packs')
  const [ready, setReady] = useState(false) // the stone from the address is read first (no double loading)
  const [dirty, setDirty] = useState(false)
  const [stones, setStones] = useState<Stone[]>(DEFAULT_STONES)
  const [stonesOk, setStonesOk] = useState(false) // false while loading or when the server didn't answer: no stone edits
  const [stonesMsg, setStonesMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [panel, setPanel] = useState<'' | 'edit' | 'new'>('')
  const [packsInfo, setPacksInfo] = useState<P[]>([])
  const [catalog, setCatalog] = useState<P[]>([])
  const version = useRef('')
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const pending = useRef(0)
  const gen = useRef(0) // bumped on any failed save: saves queued before it are dropped (they hold an old list)

  // the stone from the address (?cat=montres), chosen once the stones are known
  const wanted = useRef<string | null>(null)
  useEffect(() => {
    wanted.current = new URLSearchParams(window.location.search).get('cat')
    loadStones().finally(() => setReady(true))
  }, [])

  async function loadStones() {
    try {
      const r = await fetch('/api/admin/femme-stones', { cache: 'no-store' })
      const d = (await r.json()) as { stones?: Stone[]; version?: string; source?: string }
      if (!r.ok || !Array.isArray(d.stones)) throw new Error('load')
      setStones(d.stones)
      version.current = d.version ?? ''
      setStonesOk(d.source !== 'down')
      if (d.source === 'down') setStonesMsg({ ok: false, text: 'Le serveur ne répond pas : les catégories ne peuvent pas être changées pour le moment.' })
      const w = wanted.current
      if (w && d.stones.some((s) => s.key === w)) setTab(w)
      wanted.current = null
    } catch {
      setStonesOk(false)
      setStonesMsg({ ok: false, text: 'Les catégories ne se chargent pas. Rechargez la page.' })
    }
  }

  // photo + number of products of each stone (in stock first); again after every save
  function loadInfo() {
    Promise.all([
      fetch('/api/admin/packs', { cache: 'no-store' }).then((r) => r.json()).catch(() => null),
      fetch('/api/admin/catalog', { cache: 'no-store' }).then((r) => r.json()).catch(() => null),
    ]).then(([pk, ct]) => {
      setPacksInfo(Array.isArray(pk?.packs) ? pk.packs : [])
      setCatalog(Array.isArray(ct?.products) ? ct.products : [])
    })
  }
  useEffect(loadInfo, [])

  const extras = stones.filter((s) => !isBuiltin(s.key))
  const extraKeys = extras.map((s) => s.key)
  const listOf = (key: string): P[] => {
    if (key === 'packs') return packsInfo
    if (!isBuiltin(key)) return catalog.filter((p) => p.stone === key)
    const free = catalog.filter((p) => !(p.stone && extraKeys.includes(p.stone)))
    const cat = (p: P) => (p.category ?? '').toLowerCase()
    return key === 'montres' ? free.filter((p) => cat(p) === 'watch') : free.filter((p) => BIJOUX_CATS.includes(cat(p)))
  }
  const autoImg = (key: string) => {
    const list = listOf(key)
    const shown = list.filter((p) => p.inStock !== false)
    return photoOf(shown.find(photoOf) ?? list.find(photoOf) ?? ({} as Product))
  }

  function choose(k: string, force = false) {
    if (k === tab && !force) return
    if (!force && dirty && !confirm('Vous avez des changements non enregistrés. Les abandonner ?')) return
    setDirty(false)
    setTab(k)
    setPanel('')
    try {
      const u = new URL(window.location.href)
      if (k === 'packs') u.searchParams.delete('cat')
      else u.searchParams.set('cat', k)
      history.replaceState(null, '', u.toString())
    } catch {}
  }

  // Save the whole stones list now; saves run one after the other (each one with the newest version).
  function saveStones(next: Stone[], okText: string, after?: () => void) {
    setStones(next)
    setSaving(true)
    setStonesMsg(null)
    pending.current++
    const myGen = gen.current
    queue.current = queue.current.then(async () => {
      try {
        if (myGen !== gen.current) return // an earlier save failed: this change was made on a list that no longer counts
        const r = await fetch('/api/admin/femme-stones', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stones: next, version: version.current }),
        })
        const d = (await r.json()) as { ok?: boolean; stones?: Stone[]; version?: string; error?: string }
        if (r.ok && d.ok && Array.isArray(d.stones)) {
          version.current = d.version ?? ''
          setStones(d.stones)
          setStonesMsg({ ok: true, text: okText })
          after?.()
        } else {
          gen.current++
          setStonesMsg({ ok: false, text: errText(d.error) })
          await loadStones() // back to what the server really has (also drops the changes still waiting)
        }
      } catch {
        gen.current++
        setStonesMsg({ ok: false, text: errText('vps') })
        await loadStones()
      } finally {
        pending.current--
        if (!pending.current) setSaving(false)
      }
    })
  }

  const cur = stones.find((s) => s.key === tab) ?? stones[0]!
  const curIndex = stones.findIndex((s) => s.key === cur.key)
  const busyEditor = dirty // a product editor with unsaved changes: creating/deleting a stone would switch away from it

  return (
    <div>
      <div className="mx-auto max-w-6xl">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Produits</h1>
        <p className="mt-1 text-sm text-gray-500">Choisissez une catégorie, puis ajoutez ou changez les produits. Les catégories sont les pierres de la page Femme du site.</p>
        <nav aria-label="Catégories" className="-mx-4 mt-5 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <ul className="flex w-max gap-5 pb-2 pt-4 sm:gap-8">
            {stones.map((s) => {
              const on = s.key === tab
              const img = s.img || autoImg(s.key)
              const n = listOf(s.key).length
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
                    <span className={`mt-2.5 max-w-full break-words text-center text-[11px] font-semibold uppercase leading-tight tracking-[0.14em] ${on ? 'text-gray-900' : 'text-gray-500'}`}>{s.title}</span>
                    <span className="text-[11px] text-[#7A5C2E]">{n || (isBuiltin(s.key) ? '—' : 'vide')}</span>
                  </button>
                </li>
              )
            })}
            {stonesOk && stones.length < MAX_STONES && (
              <li>
                <button
                  type="button"
                  onClick={() => setPanel(panel === 'new' ? '' : 'new')}
                  className="flex w-[84px] flex-col items-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9A7740]"
                >
                  <span className="relative block size-[74px] p-[2px]" style={{ clipPath: GEM, background: '#C8A46B' }}>
                    <span className="grid size-full place-items-center bg-[#FBF8F3] text-[#9A7740]" style={{ clipPath: GEM }}>
                      <Plus size={26} />
                    </span>
                  </span>
                  <span className="mt-2.5 text-center text-[11px] font-semibold uppercase leading-tight tracking-[0.14em] text-[#9A7740]">Nouvelle catégorie</span>
                </button>
              </li>
            )}
          </ul>
        </nav>

        {/* the chosen stone: name, text, photo, place, delete */}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {stonesOk && (
            <button
              type="button"
              onClick={() => setPanel(panel === 'edit' ? '' : 'edit')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C8A46B]/50 bg-white px-3.5 py-1.5 text-xs font-medium text-[#7A5C2E] hover:bg-[#FBF8F3]"
            >
              <Pencil size={13} /> Modifier la catégorie « {cur.title} » (nom, photo, place)
            </button>
          )}
          {saving && (
            <span className="inline-flex items-center gap-1 text-xs text-gray-500"><Loader2 size={13} className="animate-spin" /> Enregistrement…</span>
          )}
          {stonesMsg && !saving && (
            <span role="status" className={`text-xs ${stonesMsg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{stonesMsg.text}</span>
          )}
        </div>

        {panel === 'new' && (
          <NewStone
            onCancel={() => setPanel('')}
            onCreate={(title) => {
              if (busyEditor && !confirm('Vous avez des changements non enregistrés dans les produits. Les abandonner ?')) return
              const key = makeKey(title, stones.map((s) => s.key))
              saveStones(
                [...stones, { key, title, img: '', lead: '' }],
                `Catégorie « ${title} » créée ✓ Ajoutez-lui des produits : elle apparaît sur le site dès qu'elle en a un.`,
                () => choose(key, true),
              )
            }}
          />
        )}

        {panel === 'edit' && (
          <EditStone
            key={cur.key}
            stone={cur}
            index={curIndex}
            total={stones.length}
            autoImg={autoImg(cur.key)}
            count={listOf(cur.key).length}
            onClose={() => setPanel('')}
            onSave={(patch, text) => saveStones(stones.map((s) => (s.key === cur.key ? { ...s, ...patch } : s)), text)}
            onMove={(d) => {
              const j = curIndex + d
              if (j < 0 || j >= stones.length) return
              const next = [...stones]
              ;[next[curIndex], next[j]] = [next[j]!, next[curIndex]!]
              saveStones(next, 'Place changée ✓ Le site est à jour.')
            }}
            onDelete={() => {
              if (!confirm(`Supprimer la catégorie « ${cur.title} » ? (elle est vide)`)) return
              const gone = cur
              saveStones(stones.filter((s) => s.key !== gone.key), `Catégorie « ${gone.title} » supprimée ✓`, () => choose('packs', true))
            }}
          />
        )}
      </div>
      <div className="mt-4">
        {!ready ? null : tab === 'packs' ? (
          <PacksEditor key="packs" mode="shop" embedded onDirty={setDirty} onSaved={loadInfo} />
        ) : (
          <PacksEditor
            key={tab}
            mode="catalog"
            section={tab}
            extras={extras.map((s) => ({ key: s.key, title: s.title }))}
            embedded
            onDirty={setDirty}
            onSaved={loadInfo}
          />
        )}
      </div>
    </div>
  )
}

const box = 'mt-3 rounded-2xl border border-[#C8A46B]/30 bg-white p-4 shadow-sm sm:p-5'
const field = 'mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-400'
const btn = 'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-40'

function NewStone({ onCancel, onCreate }: { onCancel: () => void; onCreate: (title: string) => void }) {
  const [title, setTitle] = useState('')
  const t = title.trim()
  return (
    <form
      className={box}
      onSubmit={(e) => {
        e.preventDefault()
        if (t) onCreate(t.slice(0, 30))
      }}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-gray-900">Nouvelle catégorie</p>
        <button type="button" onClick={onCancel} className="grid size-7 place-items-center rounded-full text-gray-500 hover:bg-gray-100" aria-label="Fermer"><X size={16} /></button>
      </div>
      <label className="mt-3 block text-xs font-medium text-gray-500">
        Nom (ex. Bagues, Boucles d&apos;oreilles, Parures)
        <input autoFocus value={title} maxLength={30} onChange={(e) => setTitle(e.target.value)} placeholder="Bagues" className={field} />
      </label>
      <p className="mt-2 text-xs text-gray-500">Ensuite : ajoutez-lui des produits (ou déplacez-en avec « Catégorie » dans un produit). Elle apparaît sur le site dès qu&apos;elle a un produit. Vous pourrez changer sa photo et sa place.</p>
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={!t} className={`${btn} bg-gray-900 text-white`}><Plus size={14} /> Créer</button>
        <button type="button" onClick={onCancel} className={`${btn} border border-gray-200 text-gray-700`}>Annuler</button>
      </div>
    </form>
  )
}

function EditStone({
  stone, index, total, autoImg, count, onClose, onSave, onMove, onDelete,
}: {
  stone: Stone
  index: number
  total: number
  autoImg: string
  count: number
  onClose: () => void
  onSave: (patch: Partial<Stone>, text: string) => void
  onMove: (d: -1 | 1) => void
  onDelete: () => void
}) {
  const [title, setTitle] = useState(stone.title)
  const [lead, setLead] = useState(stone.lead)
  const builtin = isBuiltin(stone.key)
  const changed = title.trim() !== stone.title || lead.trim() !== stone.lead
  const href = stone.key === 'packs' ? '/femme' : `/femme/${stone.key}`
  return (
    <div className={box}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-gray-900">
          Catégorie « {stone.title} » <span className="font-normal text-gray-400">· elarain.store{href}</span>
        </p>
        <button type="button" onClick={onClose} className="grid size-7 shrink-0 place-items-center rounded-full text-gray-500 hover:bg-gray-100" aria-label="Fermer"><X size={16} /></button>
      </div>
      <div className="mt-4 grid gap-5 sm:grid-cols-[150px_1fr]">
        <div>
          <p className="text-xs font-medium text-gray-500">Photo de la pierre</p>
          <div className="mt-1">
            <PhotoPicker value={stone.img || undefined} onChange={(url) => onSave({ img: url }, 'Photo changée ✓ Le site est à jour.')} label="Choisir" />
          </div>
          {stone.img ? (
            <button type="button" onClick={() => onSave({ img: '' }, 'Photo automatique ✓')} className="mt-2 text-xs text-gray-600 underline">
              Photo automatique
            </button>
          ) : (
            <p className="mt-2 text-[11px] leading-snug text-gray-400">{autoImg ? 'Pour le moment : la photo d’un produit.' : 'Pas encore de photo.'}</p>
          )}
        </div>
        <div className="space-y-3">
          <label className="block text-xs font-medium text-gray-500">
            Nom
            <input value={title} maxLength={30} onChange={(e) => setTitle(e.target.value)} className={field} />
          </label>
          <label className="block text-xs font-medium text-gray-500">
            Petit texte sous le titre <span className="text-gray-400">(optionnel)</span>
            <textarea value={lead} maxLength={200} rows={2} onChange={(e) => setLead(e.target.value)} className={field} placeholder={builtin ? 'Vide = le texte habituel' : 'ex. Bagues dorées et argentées pour chaque main.'} />
          </label>
          <button
            type="button"
            disabled={!changed || !title.trim()}
            onClick={() => onSave({ title: title.trim(), lead: lead.trim() }, 'Nom et texte enregistrés ✓ Le site est à jour.')}
            className={`${btn} bg-gray-900 text-white`}
          >
            Enregistrer le nom et le texte
          </button>
          <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
            <span className="text-xs text-gray-500">Place : {index + 1} / {total}</span>
            <button type="button" disabled={index === 0} onClick={() => onMove(-1)} className={`${btn} border border-gray-200 text-gray-700`}><ChevronLeft size={14} /> Avant</button>
            <button type="button" disabled={index === total - 1} onClick={() => onMove(1)} className={`${btn} border border-gray-200 text-gray-700`}>Après <ChevronRight size={14} /></button>
            {!builtin && (
              <button
                type="button"
                disabled={count > 0}
                title={count > 0 ? 'Videz-la d’abord' : undefined}
                onClick={onDelete}
                className={`${btn} ml-auto border border-red-200 text-red-600`}
              >
                <Trash2 size={14} /> Supprimer
              </button>
            )}
          </div>
          {!builtin && count > 0 && (
            <p className="text-[11px] text-gray-400">Pour supprimer cette catégorie, mettez d&apos;abord ses {count} produit(s) dans une autre catégorie.</p>
          )}
          {builtin && <p className="text-[11px] text-gray-400">Packs, Montres et Bijoux ne peuvent pas être supprimées.</p>}
        </div>
      </div>
    </div>
  )
}
