'use client'
import { useEffect, useRef, useState } from 'react'
import { ScanFace } from 'lucide-react'
import { startAuthentication, type PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser'

// Login page button "Face ID / empreinte". The options are fetched BEFORE the tap (iPhone needs the tap itself to open
// Face ID) and kept fresh: every 4 minutes and when the app comes back to the screen. Shown only when at least one
// device has Face ID added (Réglages).

type Pending = { challengeId: string; options: PublicKeyCredentialRequestOptionsJSON; at: number }
const FRESH_MS = 4 * 60_000 // the server keeps a challenge 5 minutes

async function post(body: Record<string, unknown>) {
  try {
    const res = await fetch('/api/auth/passkey', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    return { ok: res.ok, data: (await res.json().catch(() => ({}))) as Record<string, unknown> }
  } catch {
    return { ok: false, data: {} as Record<string, unknown> }
  }
}

export function PasskeyLogin({ onDone }: { onDone: () => void }) {
  const [show, setShow] = useState(false)
  const [pending, setPending] = useState<Pending | null>(null)
  const pendingRef = useRef<Pending | null>(null)
  pendingRef.current = pending
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  // `previous` = the page's old challenge, dropped on the server so cancels/reloads never pile up (limit 10 per IP).
  async function prepare(previous?: string) {
    const r = await post({ action: 'login-options', previous: previous ?? pendingRef.current?.challengeId })
    if (r.ok && r.data.challengeId) {
      setPending({ ...(r.data as unknown as Omit<Pending, 'at'>), at: Date.now() })
      return true
    }
    setPending(null)
    return false
  }

  useEffect(() => {
    if (typeof window === 'undefined' || !('PublicKeyCredential' in window)) return
    let alive = true
    void (async () => {
      const s = await post({ action: 'status' })
      if (!alive || !s.data.enabled || !s.data.has) return
      setShow(true)
      await prepare()
    })()
    const refresh = () => {
      if (document.visibilityState !== 'visible' || !alive) return
      const p = pendingRef.current
      if (!p || Date.now() - p.at > FRESH_MS) void prepare()
    }
    const timer = setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      alive = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function signIn() {
    const p = pending
    if (!p) return
    setBusy(true)
    setErr('')
    setPending(null) // a challenge works once
    try {
      const response = await startAuthentication({ optionsJSON: p.options })
      const r = await post({ action: 'login-verify', challengeId: p.challengeId, response })
      if (!r.ok || r.data.ok !== true) throw new Error(String(r.data.error || ''))
      onDone()
      return
    } catch (e) {
      const msg = (e as Error).name === 'NotAllowedError' ? 'Annulé. Réessayez ou utilisez le mot de passe.' : "Face ID n'a pas marché. Utilisez le mot de passe."
      const again = await prepare(p.challengeId)
      setErr(again ? msg : 'Face ID indisponible pour le moment. Utilisez le mot de passe.')
    } finally {
      setBusy(false)
    }
  }

  if (!show) return null
  return (
    <div>
      <button type="button" onClick={() => void signIn()} disabled={busy || !pending} className="ea-btn primary w-full" style={{ height: 52, fontSize: 15.5 }}>
        <ScanFace size={21} /> {busy ? 'Vérification…' : 'Entrer avec Face ID'}
      </button>
      {err && <p className="mt-2 text-center text-[13px] text-red-600">{err}</p>}
      <div className="ea-or">ou mot de passe</div>
    </div>
  )
}
