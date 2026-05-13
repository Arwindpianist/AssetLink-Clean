import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono, JetBrains_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { StaffSessionHydrator } from '@/components/staff-session-hydrator'
import { ServiceWorkerRegister } from '@/components/service-worker-register'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains-mono' })

export const metadata: Metadata = {
  metadataBase: new URL('https://condoclean.arwindpianist.com'),
  title: 'CondoClean | Cleaning Accountability Made Clear',
  description:
    'Help your management team track cleaning work, verify task completion, and improve visibility across residential properties.',
  generator: 'CondoClean',
  applicationName: 'CondoClean',
  keywords: ['condo management', 'cleaning', 'facility management', 'JMB', 'MC', 'Malaysia'],
  authors: [{ name: 'AssetLink' }],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'CondoClean',
  },
  openGraph: {
    title: 'CondoClean | Cleaning Accountability Made Clear',
    description:
      'Help your management team track cleaning work, verify task completion, and improve visibility across residential properties.',
    url: 'https://condoclean.arwindpianist.com',
    siteName: 'CondoClean',
    images: [
      {
        url: '/link-preview.png',
        width: 1024,
        height: 576,
        alt: 'CondoClean landing page preview',
      },
    ],
    locale: 'en_MY',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CondoClean | Cleaning Accountability Made Clear',
    description:
      'Help your management team track cleaning work, verify task completion, and improve visibility across residential properties.',
    images: ['/link-preview.png'],
  },
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#050505',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${geistMono.variable} ${jetbrainsMono.variable} bg-background`}
    >
      <body className="font-sans antialiased bg-background text-foreground flex min-h-screen flex-col">
        <StaffSessionHydrator />
        <ServiceWorkerRegister />
        <div className="flex-1">{children}</div>
        <footer className="border-t-4 border-white/15 bg-background">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 text-xs sm:px-6 lg:px-8">
            <span className="font-mono uppercase tracking-[0.18em] text-white/60">CondoClean</span>
            <a
              href="https://arwindpianist.com"
              target="_blank"
              rel="noreferrer"
              className="font-mono uppercase tracking-[0.18em] text-primary transition-colors hover:text-white"
            >
              Built by arwindpianist.com
            </a>
          </div>
        </footer>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
