'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { safePostLoginPath } from '@/lib/auth/safe-post-login-path'

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const from = safePostLoginPath(searchParams.get('from'))

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          remember,
        }),
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setError(data.error ?? 'Sign in failed')
        setLoading(false)
        return
      }
      router.replace(from)
      router.refresh()
    } catch {
      setError('Network error: try again when online')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-sm border border-border bg-card p-6 rounded-md">
      <h1 className="text-xl font-semibold text-foreground mb-1">CondoClean</h1>
      <p className="text-sm text-muted-foreground mb-4">
        Remember Me keeps you signed in for up to 30 days on this device (shorter if you clear
        site data).
      </p>
      <p className="text-xs text-muted-foreground mb-6 border border-border rounded-md p-3 bg-muted/30">
        Sign in with the email and password your property manager created in Admin. If you forgot
        your password, ask them to set a new one.
      </p>
      {process.env.NODE_ENV === 'development' ? (
        <p className="text-xs text-muted-foreground mb-6 font-mono leading-relaxed">
          Local dev: run <span className="text-foreground">pnpm db:seed</span>, then sign in as{' '}
          <span className="text-foreground">staff@condoclean.local</span> /{' '}
          <span className="text-foreground">demo1234</span> (or your{' '}
          <span className="text-foreground">SEED_STAFF_PASSWORD</span>). To use your own address, set{' '}
          <span className="text-foreground">SEED_EXTRA_EMAIL</span> to that exact string (for example{' '}
          <span className="text-foreground">you@gmail.com</span> is not the same as{' '}
          <span className="text-foreground">you@gmail.local</span>), set{' '}
          <span className="text-foreground">SEED_EXTRA_PASSWORD</span> (8+ characters), optional{' '}
          <span className="text-foreground">SEED_EXTRA_NAME</span>, then run{' '}
          <span className="text-foreground">pnpm db:seed</span> again. Seeding resets demo data.
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="font-mono text-sm"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="font-mono text-sm"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="size-4 rounded-sm border border-input bg-background accent-primary"
          />
          Remember Me: stay signed in on this device
        </label>

        {error && (
          <>
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
            {process.env.NODE_ENV === 'development' ? (
              <p className="text-xs text-muted-foreground">
                Dev check: that message also means wrong password. Your email must match a row in
                the database exactly, including the part after @.
              </p>
            ) : null}
          </>
        )}

        <Button type="submit" className="w-full min-h-14 text-base active:scale-[0.99]" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign In'}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        <Link href="/scan" className="text-primary hover:underline">
          Scanner entry
        </Link>{' '}
        (requires sign in)
      </p>
    </div>
  )
}

export default function LoginPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 bg-background">
      <Suspense
        fallback={
          <div className="w-full max-w-sm border border-border bg-card p-6 rounded-md text-sm text-muted-foreground font-mono">
            Loading…
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </main>
  )
}
