import type { Metadata, Viewport } from 'next'
import { AdminShell } from '@/components/admin/admin-shell'
import './admin.css'

// Admin = its own installable app ("Elarain Admin"), separate from the shop's manifest and icons.
export const metadata: Metadata = {
  title: { absolute: 'Elarain Admin' },
  manifest: '/anoir/manifest.webmanifest',
  robots: { index: false, follow: false },
  icons: {
    icon: [{ url: '/anoir/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/anoir/apple-touch-icon.png', sizes: '180x180' }],
  },
  appleWebApp: { capable: true, title: 'Elarain Admin', statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  themeColor: '#F9E6DE',
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>
}
