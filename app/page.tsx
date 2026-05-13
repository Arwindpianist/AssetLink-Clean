import type { Metadata } from 'next'
import { LandingPage } from '@/components/landing/landing-page'

export const metadata: Metadata = {
  title: 'CondoClean | Cleaning Accountability Made Clear',
  description:
    'Help your management team track cleaning work, verify task completion, and improve visibility across residential properties.',
}

export default function Home() {
  return <LandingPage />
}
