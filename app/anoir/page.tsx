'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { PasskeyLogin } from '@/components/admin/passkey-login'

export default function AdminLoginPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [shake, setShake] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [lockedSeconds, setLockedSeconds] = useState(0)

  // Countdown timer during lockout
  useEffect(() => {
    if (lockedSeconds <= 0) return
    const t = setInterval(() => {
      setLockedSeconds(s => {
        if (s <= 1) { clearInterval(t); return 0 }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [lockedSeconds])

  const goIn = () => router.replace('/anoir/dashboard')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading || lockedSeconds > 0) return

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })

      const data = await res.json()

      if (data.success) {
        goIn()
        return
      }

      if (data.locked) {
        setLockedSeconds(data.secondsLeft)
        setError(`Trop de tentatives. Bloqué ${Math.ceil(data.secondsLeft / 60)} minutes.`)
      } else {
        const left = data.attemptsLeft
        setError(`Mot de passe incorrect. ${left} tentative${left > 1 ? 's' : ''} restante${left > 1 ? 's' : ''}.`)
      }

      setShake(true)
      setTimeout(() => setShake(false), 600)
    } catch {
      setError('Erreur de connexion. Réessayez.')
    }

    setPassword('')
    setLoading(false)
  }

  const isLocked = lockedSeconds > 0
  const minutes = Math.floor(lockedSeconds / 60)
  const seconds = lockedSeconds % 60

  return (
    <div className="ea-login">
      <div className={`ea-login-card ${shake ? 'ea-shake' : ''}`}>
        <div className="text-center mb-7">
          <div className="ea-logo mx-auto mb-4" style={{ width: 56, height: 56, borderRadius: 18, fontSize: 24 }}>
            {isLocked ? <Lock size={24} /> : 'E'}
          </div>
          <h1 className="text-[22px] font-bold tracking-tight" style={{ color: 'var(--ea-text)' }}>Elarain Admin</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--ea-muted)' }}>Commandes, retours et packs</p>
        </div>

        {isLocked ? (
          <div className="text-center space-y-4">
            <div className="ea-note err">
              <b>Accès bloqué</b> — trop de tentatives incorrectes
            </div>
            <div className="text-4xl font-bold tabular-nums" style={{ color: 'var(--ea-text)' }}>
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </div>
            <p className="text-xs" style={{ color: 'var(--ea-subtle)' }}>
              Réessayez dans {minutes > 0 ? `${minutes} min ${seconds}s` : `${seconds}s`}
            </p>
          </div>
        ) : (
          <>
            <PasskeyLogin onDone={goIn} />
            <form onSubmit={handleLogin} className="space-y-3">
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError('') }}
                  className="ea-input pr-12"
                  style={error ? { borderColor: '#F04438' } : undefined}
                  placeholder="Mot de passe"
                  aria-label="Mot de passe"
                  autoComplete="current-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--ea-subtle)' }}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Cacher' : 'Afficher'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {error && <p className="text-[13px] text-red-600 font-medium">{error}</p>}

              <button type="submit" disabled={loading || !password} className="ea-btn w-full" style={{ height: 50, background: '#14141B', color: '#fff', border: 0 }}>
                {loading
                  ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Vérification…</>
                  : 'Se connecter'}
              </button>
            </form>
          </>
        )}

        <p className="text-center text-xs mt-6" style={{ color: 'var(--ea-subtle)' }}>
          Accès réservé à l&apos;administrateur
        </p>
      </div>
    </div>
  )
}
