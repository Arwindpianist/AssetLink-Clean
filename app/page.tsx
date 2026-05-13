import type { Metadata } from 'next'
import { LandingPage } from '@/components/landing/landing-page'

export const metadata: Metadata = {
  title: 'CondoClean | Real-Time Accountability',
  description:
    'Geofenced cleaning management with QR validation, offline-safe logging, and native web push alerts.',
}

export default function Home() {
  return <LandingPage />
}
