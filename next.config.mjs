/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'hebbkx1anhila5yf.public.blob.vercel-storage.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'drive.google.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'github.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'raw.githubusercontent.com',
        pathname: '/**',
      },
    ],
  },
  experimental: {
    optimizeCss: true,
  },
  compress: true,
  // Femme structure (2026-12-01): the old category pages now live under /femme (same lists, new look).
  // Temporary (307) for the first weeks so a rollback is clean; switch to permanent: true once Anoir keeps it.
  async redirects() {
    return [
      { source: '/packs', destination: '/femme', permanent: false },
      { source: '/watches', destination: '/femme/montres', permanent: false },
      { source: '/femme/packs', destination: '/femme', permanent: false },
    ]
  },
}

export default nextConfig
