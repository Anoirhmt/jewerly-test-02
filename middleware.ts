import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { SESSION_COOKIE, verifySessionToken } from '@/lib/admin-session'

// Files of the installable admin app: the phone fetches them before any login.
const APP_FILES = new Set([
  '/anoir/sw.js',
  '/anoir/manifest.webmanifest',
  '/anoir/icon-192.png',
  '/anoir/icon-512.png',
  '/anoir/icon-maskable-512.png',
  '/anoir/apple-touch-icon.png',
])

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // The page head always links the shop's /manifest.webmanifest (app/manifest.ts). When an ADMIN page asks for it
  // (iPhone "Add to Home Screen" on /anoir...), answer with the admin app file so the icon opens the admin, not the shop.
  if (pathname === '/manifest.webmanifest') {
    let fromAdmin = false
    try {
      const ref = new URL(request.headers.get('referer') || '')
      fromAdmin = ref.host === request.nextUrl.host && (ref.pathname === '/anoir' || ref.pathname.startsWith('/anoir/'))
    } catch {}
    if (!fromAdmin) return NextResponse.next()
    const res = NextResponse.rewrite(new URL('/anoir/manifest.webmanifest', request.url))
    res.headers.set('Cache-Control', 'no-store')
    return res
  }

  if (APP_FILES.has(pathname)) return NextResponse.next()

  const loggedIn = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value)

  // The login page itself stays open; already logged in (e.g. the installed app) -> straight to the dashboard.
  if (pathname === '/anoir') {
    if (loggedIn && request.method === 'GET') return NextResponse.redirect(new URL('/anoir/dashboard', request.url))
    return NextResponse.next()
  }

  if (loggedIn) return NextResponse.next()

  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 })
  }
  return NextResponse.redirect(new URL('/anoir', request.url))
}

export const config = {
  matcher: ['/manifest.webmanifest', '/anoir/:path*', '/api/admin/:path*', '/api/retours/:path*'],
}
