'use client'
import { useEffect, useState } from 'react'
import { Bell, BellOff, Check, Download, Loader2, ScanFace, Send, Share, Smartphone, Trash2, Plus } from 'lucide-react'
import { startRegistration } from '@simplewebauthn/browser'

// Réglages: phone notifications for new website orders, Face ID login, installing the admin as an app.

async function api(url: string, body: Record<string, unknown>) {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' })
    const data = (await r.json().catch(() => ({}))) as Record<string, any>
    if (r.status === 401 && data.error === 'unauthorized') data.error = 'Session expirée : reconnectez-vous.'
    return { ok: r.ok, status: r.status, data }
  } catch {
    return { ok: false, status: 0, data: { error: 'Pas de connexion. Réessayez.' } as Record<string, any> }
  }
}

function isIOS() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}
function isInstalled() {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true
}
function deviceLabel() {
  const ua = navigator.userAgent
  if (/iPhone/.test(ua)) return 'iPhone'
  if (/iPad/.test(ua)) return 'iPad'
  if (/Android/.test(ua)) return 'Android'
  if (/Macintosh/.test(ua)) return 'Mac'
  if (/Windows/.test(ua)) return 'Windows'
  return 'Appareil'
}
function keyBytes(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}
async function swReady(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  try {
    await navigator.serviceWorker.register('/anoir/sw.js', { scope: '/anoir/' })
    return await Promise.race([navigator.serviceWorker.ready, new Promise<null>((ok) => setTimeout(() => ok(null), 6000))])
  } catch {
    return null
  }
}

export default function ReglagesPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <p className="text-sm" style={{ color: 'var(--ea-muted)' }}>
        Ces réglages valent pour <b>cet appareil</b>. Faites-les sur votre iPhone, dans l&apos;app installée.
      </p>
      <InstallCard />
      <PushCard />
      <FaceIdCard />
    </div>
  )
}

// ───────────────────────────── install
function InstallCard() {
  const [installed, setInstalled] = useState<boolean | null>(null)
  const [ios, setIos] = useState(false)
  const [prompt, setPrompt] = useState<any>(null)
  useEffect(() => {
    setInstalled(isInstalled())
    setIos(isIOS())
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e) }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])
  if (installed === null) return null
  return (
    <section className="ea-card">
      <h2><span className="ea-chip-icon"><Smartphone size={18} /></span> App Elarain Admin
        {installed && <span className="ea-pill ok ml-auto"><Check size={13} /> Installée</span>}</h2>
      {installed ? (
        <p className="ea-help">Vous utilisez l&apos;app. Elle s&apos;ouvre directement sur le tableau de bord.</p>
      ) : ios ? (
        <>
          <p className="ea-help">Installez l&apos;app sur l&apos;écran d&apos;accueil (obligatoire pour les notifications sur iPhone) :</p>
          <ol className="mt-3 space-y-2 text-[14px]" style={{ color: 'var(--ea-text)' }}>
            <li>1. Ouvrez <b>www.elarain.store/anoir</b> dans <b>Safari</b>.</li>
            <li className="flex items-center gap-1.5">2. Touchez <Share size={16} /> <b>Partager</b>.</li>
            <li>3. Choisissez <b>« Sur l&apos;écran d&apos;accueil »</b> puis <b>Ajouter</b>.</li>
            <li>4. Ouvrez <b>Elarain Admin</b> depuis l&apos;écran d&apos;accueil et revenez ici.</li>
          </ol>
        </>
      ) : prompt ? (
        <div className="mt-3">
          <button className="ea-btn primary" onClick={async () => { prompt.prompt(); await prompt.userChoice.catch(() => null); setPrompt(null); setInstalled(isInstalled()) }}>
            <Download size={17} /> Installer l&apos;app
          </button>
        </div>
      ) : (
        <p className="ea-help">Dans Chrome : menu ⋮ → <b>Installer l&apos;application</b> (ou « Ajouter à l&apos;écran d&apos;accueil »).</p>
      )}
    </section>
  )
}

// ───────────────────────────── notifications
function PushCard() {
  const [supported, setSupported] = useState<boolean | null>(null)
  const [needsInstall, setNeedsInstall] = useState(false)
  const [on, setOn] = useState(false)
  const [devices, setDevices] = useState<{ label: string; since: string }[]>([])
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function refresh() {
    const reg = await swReady()
    const sub = reg ? await reg.pushManager.getSubscription().catch(() => null) : null
    const r = await api('/api/admin/push', { action: 'status', endpoint: sub?.endpoint || '' })
    if (r.ok && r.data.ok) {
      setDevices(r.data.devices || [])
      setOn(!!sub && !!r.data.thisDevice && Notification.permission === 'granted')
    } else if (r.data.error) {
      setMsg({ ok: false, text: r.data.error === 'vps' || r.data.error === 'server' ? 'Le serveur ne répond pas.' : String(r.data.error) })
    }
  }

  useEffect(() => {
    const ok = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
    setNeedsInstall(isIOS() && !isInstalled())
    setSupported(ok)
    if (ok) void refresh()
  }, [])

  async function enable() {
    setBusy('on'); setMsg(null)
    try {
      const perm = await Notification.requestPermission()
      if (perm !== 'granted') throw new Error('Notifications refusées. Autorisez-les dans les réglages du téléphone (Notifications → Elarain Admin).')
      const reg = await swReady()
      if (!reg) throw new Error("L'app n'est pas prête. Fermez-la et rouvrez-la.")
      const st = await api('/api/admin/push', { action: 'status' })
      if (!st.data.key) throw new Error('Le serveur ne répond pas.')
      let sub = await reg.pushManager.getSubscription()
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(st.data.key) })
      const r = await api('/api/admin/push', { action: 'subscribe', sub: sub.toJSON(), label: deviceLabel() })
      if (!r.data.ok) throw new Error(r.data.error === 'invalid' ? 'Ce navigateur ne peut pas recevoir les notifications.' : String(r.data.error || 'Erreur.'))
      setMsg({ ok: true, text: 'Activé. Touchez « Tester » pour essayer.' })
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message || 'Erreur.' })
    } finally {
      setBusy('')
      await refresh()
    }
  }

  async function disable() {
    setBusy('off'); setMsg(null)
    const reg = await swReady()
    const sub = reg ? await reg.pushManager.getSubscription().catch(() => null) : null
    if (sub) {
      await api('/api/admin/push', { action: 'unsubscribe', endpoint: sub.endpoint })
      await sub.unsubscribe().catch(() => false)
    }
    setBusy('')
    setMsg({ ok: true, text: 'Désactivé sur cet appareil.' })
    await refresh()
  }

  async function test() {
    setBusy('test'); setMsg(null)
    const r = await api('/api/admin/push', { action: 'test' })
    setBusy('')
    if (r.data.ok) setMsg({ ok: true, text: r.data.sent ? `Envoyé à ${r.data.sent} appareil${r.data.sent > 1 ? 's' : ''}. Il arrive dans quelques secondes.` : "Aucun appareil n'est activé." })
    else setMsg({ ok: false, text: r.data.error === 'limit' ? 'Attendez une minute avant un autre test.' : 'Le serveur ne répond pas.' })
  }

  return (
    <section className="ea-card">
      <h2><span className="ea-chip-icon"><Bell size={18} /></span> Notifications
        {supported && !needsInstall && <span className={`ea-pill ${on ? 'ok' : 'off'} ml-auto`}>{on ? 'Activées' : 'Désactivées'}</span>}</h2>
      <p className="ea-help">Le téléphone sonne à chaque nouvelle commande du site (panier, pages pub, page produit) : produit et total seulement, jamais le nom ou le numéro du client.</p>

      {supported === false && <p className="ea-note err mt-3">Ce navigateur ne reçoit pas de notifications.</p>}
      {supported && needsInstall && <p className="ea-note info mt-3">Sur iPhone, installez d&apos;abord l&apos;app (carte ci-dessus), puis activez ici depuis l&apos;app.</p>}
      {supported && !needsInstall && (
        <div className="mt-4 flex flex-wrap gap-2">
          {!on ? (
            <button className="ea-btn primary" disabled={!!busy} onClick={enable}>
              {busy === 'on' ? <Loader2 size={17} className="animate-spin" /> : <Bell size={17} />} Activer
            </button>
          ) : (
            <>
              <button className="ea-btn primary" disabled={!!busy} onClick={test}>
                {busy === 'test' ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />} Tester
              </button>
              <button className="ea-btn" disabled={!!busy} onClick={disable}>
                {busy === 'off' ? <Loader2 size={17} className="animate-spin" /> : <BellOff size={17} />} Désactiver
              </button>
            </>
          )}
        </div>
      )}
      {msg && <p className={`ea-note ${msg.ok ? 'ok' : 'err'} mt-3`}>{msg.text}</p>}
      {devices.length > 0 && (
        <div className="mt-4">
          {devices.map((d, i) => (
            <div key={i} className="ea-row"><span>{d.label || 'Appareil'}</span><span style={{ color: 'var(--ea-subtle)' }}>depuis {d.since}</span></div>
          ))}
        </div>
      )}
    </section>
  )
}

// ───────────────────────────── Face ID
type Device = { id: string; device: string; created: string; lastUsed: string; valid: boolean }

function FaceIdCard() {
  const [supported, setSupported] = useState<boolean | null>(null)
  const [enabled, setEnabled] = useState(true)
  const [devices, setDevices] = useState<Device[] | null>(null)
  const [adding, setAdding] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, setPending] = useState<{ challengeId: string; options: any; at: number } | null>(null)

  async function load() {
    const r = await api('/api/auth/passkey', { action: 'list' })
    if (r.ok) { setDevices(r.data.devices || []); setEnabled(r.data.enabled !== false) }
    else setMsg({ ok: false, text: r.data.error || 'Le serveur ne répond pas.' })
  }

  useEffect(() => {
    setSupported(typeof window !== 'undefined' && 'PublicKeyCredential' in window)
    void load()
  }, [])

  // Step 1: the password again (the server asks for it), which also fetches the Face ID options.
  async function checkPassword(e: React.FormEvent) {
    e.preventDefault()
    if (!password || busy) return
    setBusy(true); setMsg(null)
    const o = await api('/api/auth/passkey', { action: 'register-options', password })
    setPassword('')
    setBusy(false)
    if (!o.ok) return setMsg({ ok: false, text: o.data.error || 'Erreur.' })
    setPending({ challengeId: o.data.challengeId, options: o.data.options, at: Date.now() })
  }

  // Step 2: iPhone opens Face ID only straight from a tap, so this tap calls it with no waiting before.
  async function addDevice() {
    const p = pending
    if (!p || busy) return
    if (Date.now() - p.at > 4 * 60_000) { // the server keeps it 5 minutes
      setPending(null)
      return setMsg({ ok: false, text: 'Trop long. Recommencez.' })
    }
    setBusy(true); setMsg(null)
    try {
      let response
      try {
        response = await startRegistration({ optionsJSON: p.options })
      } catch (err) {
        const n = (err as Error).name
        throw new Error(n === 'InvalidStateError' ? 'Cet appareil a déjà Face ID.' : n === 'NotAllowedError' ? 'Annulé. Recommencez.' : "Face ID n'a pas pu être ajouté.")
      }
      const v = await api('/api/auth/passkey', { action: 'register-verify', challengeId: p.challengeId, response })
      if (!v.ok) throw new Error(v.data.error || 'Erreur.')
      setMsg({ ok: true, text: 'Face ID ajouté. À la prochaine connexion, touchez « Entrer avec Face ID ».' })
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message })
    } finally {
      setPending(null) // a challenge works once
      setAdding(false)
      setBusy(false)
      await load()
    }
  }

  async function remove(d: Device) {
    if (!confirm(`Retirer Face ID de « ${d.device} » ? Cet appareil devra utiliser le mot de passe.`)) return
    const r = await api('/api/auth/passkey', { action: 'remove', id: d.id })
    setMsg(r.ok ? { ok: true, text: 'Retiré.' } : { ok: false, text: r.data.error || 'Erreur.' })
    await load()
  }

  return (
    <section className="ea-card">
      <h2><span className="ea-chip-icon"><ScanFace size={18} /></span> Face ID / empreinte
        {devices && <span className={`ea-pill ${devices.some((d) => d.valid) ? 'ok' : 'off'} ml-auto`}>{devices.some((d) => d.valid) ? 'Activé' : 'Pas encore'}</span>}</h2>
      <p className="ea-help">Entrez dans l&apos;admin avec Face ID au lieu du mot de passe. La clé reste dans le téléphone (iCloud la partage avec vos autres appareils Apple).</p>

      {supported === false && <p className="ea-note err mt-3">Cet appareil ne gère pas Face ID / empreinte pour les sites.</p>}
      {!enabled && <p className="ea-note err mt-3">Face ID est coupé pour le moment.</p>}

      {devices && devices.length > 0 && (
        <div className="mt-4">
          {devices.map((d) => (
            <div key={d.id} className="ea-row">
              <span className="min-w-0">
                <b className="font-semibold">{d.device}</b>
                <span className="block text-xs" style={{ color: 'var(--ea-subtle)' }}>
                  ajouté {d.created}{d.lastUsed ? ` · utilisé ${d.lastUsed}` : ''}
                  {!d.valid && ' · ne marche plus (mot de passe changé) : retirez-le puis ajoutez à nouveau'}
                </span>
              </span>
              <button className="ea-btn danger" style={{ height: 36, padding: '0 10px' }} onClick={() => remove(d)} aria-label="Retirer">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {supported && enabled && (
        adding && pending ? (
          <div className="mt-4 space-y-2">
            <p className="ea-note ok">Mot de passe correct. Touchez le bouton, puis regardez le téléphone (Face ID).</p>
            <div className="flex gap-2">
              <button className="ea-btn primary" disabled={busy} onClick={addDevice}>
                {busy ? <Loader2 size={17} className="animate-spin" /> : <ScanFace size={17} />} Activer Face ID
              </button>
              <button type="button" className="ea-btn" onClick={() => { setAdding(false); setPending(null) }}>Annuler</button>
            </div>
          </div>
        ) : adding ? (
          <form onSubmit={checkPassword} className="mt-4 space-y-2">
            <p className="text-[13.5px]" style={{ color: 'var(--ea-muted)' }}>Pour la sécurité, tapez d&apos;abord le mot de passe de l&apos;admin :</p>
            <input type="password" className="ea-input" placeholder="Mot de passe" value={password} autoComplete="current-password"
              onChange={(e) => setPassword(e.target.value)} autoFocus />
            <div className="flex gap-2">
              <button className="ea-btn primary" disabled={busy || !password}>
                {busy ? <Loader2 size={17} className="animate-spin" /> : <Check size={17} />} Continuer
              </button>
              <button type="button" className="ea-btn" onClick={() => { setAdding(false); setPassword('') }}>Annuler</button>
            </div>
          </form>
        ) : (
          <button className="ea-btn primary mt-4" onClick={() => { setAdding(true); setMsg(null) }}>
            <Plus size={17} /> Ajouter cet appareil
          </button>
        )
      )}
      {msg && <p className={`ea-note ${msg.ok ? 'ok' : 'err'} mt-3`}>{msg.text}</p>}
    </section>
  )
}
