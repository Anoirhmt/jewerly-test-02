'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  LayoutDashboard, Package, RotateCcw, ScanLine, ChevronDown, Globe, Inbox, Sparkles, Plus,
  History, Settings, RefreshCw, LogOut, Menu, Camera, PackageCheck,
  MessageCircle, ShoppingBag, Bot, CalendarDays, Tag, Megaphone, SlidersHorizontal, X,
} from 'lucide-react'
import { getRetourOrders } from '@/lib/retours-api'

// The admin frame (sidebar on a computer, drawer + bottom tab bar on a phone). Used by app/anoir/layout.tsx.

interface NavCounts {
  tousLesColis: number
  retoursRecus: number
  retoursWH: number
  nonScannes: number
  toSendWebsite: number
  toSendSara: number
  toSendManual: number
}

type NavLeaf = { href: string; label: string; icon: any; countKey?: keyof NavCounts; badge?: string }
type NavBranch = { id: string; label: string; icon: any; children: NavLeaf[]; countKeys: (keyof NavCounts)[]; badge?: string }
type NavEntry = NavLeaf | NavBranch

const navMain: NavEntry[] = [
  { href: '/anoir/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/anoir/tous-les-colis', label: 'Tous les colis', icon: Package },
  {
    id: 'commandes',
    label: 'Commandes',
    icon: ShoppingBag,
    countKeys: ['toSendManual', 'toSendWebsite', 'toSendSara'],
    children: [
      { href: '/anoir/nouvelle-commande', label: 'Nouvelle commande', icon: Sparkles, countKey: 'toSendManual' },
      { href: '/anoir/orders', label: 'Site web', icon: Globe, countKey: 'toSendWebsite' },
      { href: '/anoir/sara-orders', label: 'Sara', icon: Bot, countKey: 'toSendSara' },
    ],
  },
  {
    id: 'retours',
    label: 'Retours',
    icon: RotateCcw,
    countKeys: ['nonScannes'],
    badge: 'red',
    children: [
      { href: '/anoir/retours', label: 'Tous les retours', icon: Inbox, countKey: 'tousLesColis', badge: 'gray' },
      { href: '/anoir/retours-recus', label: 'Retours reçus', icon: PackageCheck, countKey: 'retoursRecus', badge: 'green' },
      { href: '/anoir/non-scannes', label: 'Non reçus', icon: ScanLine, countKey: 'nonScannes', badge: 'red' },
    ],
  },
  { href: '/anoir/scan', label: 'Scanner', icon: Camera },
  { href: '/anoir/historique', label: 'Historique', icon: History },
]

const navAdmin: NavEntry[] = [
  { href: '/anoir/journal', label: 'Journal', icon: CalendarDays },
  { href: '/anoir/sara', label: 'Sara Chat', icon: MessageCircle },
  { href: '/anoir/packs', label: 'Produits', icon: Tag },
  { href: '/anoir/offres', label: 'Offres pub', icon: Megaphone },
]

const navOutils: NavEntry[] = [
  { href: '/anoir/reglages', label: 'Réglages', icon: SlidersHorizontal },
  { href: '/anoir/config', label: 'Config API', icon: Settings },
  { href: '/anoir/sync', label: 'Cloud Sync', icon: RefreshCw },
]

const EMPTY: NavCounts = { tousLesColis: 0, retoursRecus: 0, retoursWH: 0, nonScannes: 0, toSendWebsite: 0, toSendSara: 0, toSendManual: 0 }

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [counts, setCounts] = useState<NavCounts>(EMPTY)
  const [apiConnected, setApiConnected] = useState(false)

  // The shop's app/manifest.ts always wins in the page head, so point the page at the ADMIN app file here
  // (Safari reads it when "Add to Home Screen" is tapped, Chrome follows the change). Put back when leaving the admin.
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
    if (!link) return
    const shop = link.getAttribute('href')
    link.setAttribute('href', '/anoir/manifest.webmanifest')
    return () => { if (shop) link.setAttribute('href', shop) }
  }, [])

  // The installable app's service worker (notifications + offline page). Scope: /anoir/ only.
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/anoir/sw.js', { scope: '/anoir/' }).catch(() => {})
  }, [])

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (pathname === '/anoir') return
    getRetourOrders().then(({ orders }) => {
      setCounts(c => ({
        ...c,
        tousLesColis: orders.length,
        retoursRecus: orders.filter(o => o.received).length,
        retoursWH: 0,
        nonScannes: orders.filter(o => !o.received).length,
      }))
      setApiConnected(orders.length > 0)
    })
    // Confirmed orders still waiting to be sent to Riyalto
    fetch('/api/admin/orders/data?source=all', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then((d: { rows?: { source: string; sara_status: string; riyalto_status: string }[] } | null) => {
        if (!d?.rows) return
        const waiting = d.rows.filter(r => r.sara_status === 'confirmed' && r.riyalto_status !== 'sent')
        const of = (src: string) => waiting.filter(r => r.source === src).length
        setCounts(c => ({ ...c, toSendWebsite: of('website'), toSendSara: of('sara'), toSendManual: of('manual') }))
      })
      .catch(() => {})
  }, [pathname])

  if (pathname === '/anoir') return <div className="ea">{children}</div>

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/anoir')
  }

  const allNav = [...navMain, ...navAdmin, ...navOutils]
  const branch = allNav.find((n): n is NavBranch => 'children' in n && n.children.some(c => c.href === pathname))
  const leaf = branch
    ? branch.children.find(c => c.href === pathname)
    : allNav.find((n): n is NavLeaf => 'href' in n && n.href === pathname)
  const toSend = counts.toSendManual + counts.toSendWebsite + counts.toSendSara

  const tabs = [
    { href: '/anoir/dashboard', label: 'Accueil', icon: LayoutDashboard, active: pathname === '/anoir/dashboard' },
    { href: '/anoir/orders', label: 'Commandes', icon: ShoppingBag, active: branch?.id === 'commandes', count: toSend },
    { href: '/anoir/scan', label: 'Scanner', icon: Camera, active: pathname === '/anoir/scan' },
    { href: '/anoir/packs', label: 'Produits', icon: Tag, active: pathname === '/anoir/packs' || pathname === '/anoir/offres' },
  ]

  return (
    <div className="ea">
      {open && <div className="ea-scrim" onClick={() => setOpen(false)} />}

      <aside className={`ea-side ${open ? 'open' : ''}`} aria-label="Menu">
        <div className="ea-brand">
          <div className="ea-logo">E</div>
          <div className="min-w-0 flex-1">
            <b>Elarain</b>
            <small>Admin</small>
          </div>
          <button className="ea-icon-btn ea-hide-lg" onClick={() => setOpen(false)} aria-label="Fermer"><X size={18} /></button>
        </div>

        <nav className="ea-nav">
          <NavGroup label="Principal" items={navMain} pathname={pathname} counts={counts} />
          <NavGroup label="Boutique" items={navAdmin} pathname={pathname} counts={counts} />
          <NavGroup label="Outils" items={navOutils} pathname={pathname} counts={counts} />
        </nav>

        <div className="ea-side-foot">
          <div className="ea-status">
            <span className={`ea-dot ${apiConnected ? '' : 'off'}`} />
            {apiConnected ? 'Riyalto connecté' : 'Riyalto non joignable'}
          </div>
          <button onClick={handleLogout} className="ea-item">
            <span><LogOut size={17} /> Déconnexion</span>
          </button>
        </div>
      </aside>

      <div className="ea-col">
        <header className="ea-top">
          <button onClick={() => setOpen(true)} className="ea-icon-btn ea-hide-lg" aria-label="Menu">
            <Menu size={19} />
          </button>
          <div className="ea-title">
            {branch && <small>{branch.label}</small>}
            <h1>{leaf?.label || 'Admin'}</h1>
          </div>
          {pathname !== '/anoir/nouvelle-commande' && (
            <Link href="/anoir/nouvelle-commande" className="ea-cta" aria-label="Nouvelle commande">
              <Plus size={17} /> <span className="hidden sm:inline">Nouvelle commande</span>
            </Link>
          )}
          <Link href="/anoir/reglages" className="ea-icon-btn" aria-label="Réglages">
            <SlidersHorizontal size={18} />
          </Link>
        </header>
        <main className="ea-main">{children}</main>
      </div>

      <nav className="ea-tabs" aria-label="Raccourcis">
        {tabs.map(t => (
          <Link key={t.href} href={t.href} className={`ea-tab ${t.active ? 'active' : ''}`}>
            <t.icon size={22} strokeWidth={t.active ? 2.4 : 2} />
            {t.label}
            {!!t.count && <span className="ea-badge">{t.count}</span>}
          </Link>
        ))}
        <button className="ea-tab" onClick={() => setOpen(true)}>
          <Menu size={22} />
          Plus
          {counts.nonScannes > 0 && <span className="ea-badge red">{counts.nonScannes}</span>}
        </button>
      </nav>
    </div>
  )
}

function Badge({ count, tone }: { count: number; tone?: string }) {
  if (count <= 0) return null
  return <span className={`ea-badge ${tone || ''}`}>{count}</span>
}

function NavLink({ item, pathname, counts }: { item: NavLeaf; pathname: string; counts: NavCounts }) {
  const { href, label, icon: Icon, countKey, badge } = item
  return (
    <Link href={href} className={`ea-item ${pathname === href ? 'active' : ''}`}>
      <span><Icon size={17} /> {label}</span>
      {countKey && <Badge count={counts[countKey]} tone={badge} />}
    </Link>
  )
}

function NavDropdown({ item, pathname, counts }: { item: NavBranch; pathname: string; counts: NavCounts }) {
  const { id, label, icon: Icon, children, countKeys, badge } = item
  const storeKey = `elarain-nav-${id}`
  const hasActive = children.some(c => c.href === pathname)
  const [open, setOpen] = useState(hasActive)

  useEffect(() => {
    try {
      if (localStorage.getItem(storeKey) === '1') setOpen(true)
    } catch {}
  }, [storeKey])

  useEffect(() => {
    if (hasActive) setOpen(true)
  }, [hasActive])

  function toggle() {
    const next = !open
    setOpen(next)
    try {
      localStorage.setItem(storeKey, next ? '1' : '0')
    } catch {}
  }

  const total = countKeys.reduce((s, k) => s + counts[k], 0)
  return (
    <div>
      <button type="button" onClick={toggle} aria-expanded={open} className={`ea-item ${hasActive && !open ? 'active' : ''}`}>
        <span><Icon size={17} /> {label}</span>
        <span className="flex items-center gap-1.5">
          {!open && <Badge count={total} tone={badge} />}
          <ChevronDown size={15} className={`ea-chev ${open ? 'open' : ''}`} />
        </span>
      </button>
      {open && (
        <div className="ea-sub space-y-0.5">
          {children.map(c => <NavLink key={c.href} item={c} pathname={pathname} counts={counts} />)}
        </div>
      )}
    </div>
  )
}

function NavGroup({ label, items, pathname, counts }: { label: string; items: NavEntry[]; pathname: string; counts: NavCounts }) {
  return (
    <div>
      <p className="ea-nav-label">{label}</p>
      <div className="space-y-0.5">
        {items.map(item =>
          'children' in item
            ? <NavDropdown key={item.id} item={item} pathname={pathname} counts={counts} />
            : <NavLink key={item.href} item={item} pathname={pathname} counts={counts} />,
        )}
      </div>
    </div>
  )
}
