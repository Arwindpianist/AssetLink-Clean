import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifySessionToken } from '@/lib/auth/jwt'
import { SESSION_COOKIE } from '@/lib/auth/session'
import { isManagerRole } from '@/lib/auth/roles'
import { safePostLoginPath } from '@/lib/auth/safe-post-login-path'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname === '/') {
    return NextResponse.next()
  }

  if (pathname.startsWith('/.well-known')) {
    return NextResponse.next()
  }

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/icon') ||
    pathname.endsWith('.png') ||
    pathname.endsWith('.ico') ||
    pathname === '/manifest.json' ||
    pathname === '/sw.js'
  ) {
    return NextResponse.next()
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value
  const session = token ? await verifySessionToken(token) : null

  if (pathname === '/login' || pathname === '/api/auth/login' || pathname === '/api/auth/logout') {
    if (session && pathname === '/login') {
      return NextResponse.redirect(new URL('/scan', request.url))
    }
    return NextResponse.next()
  }

  if (!session) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('from', safePostLoginPath(pathname))
    return NextResponse.redirect(loginUrl)
  }

  if (pathname.startsWith('/api/admin')) {
    if (!isManagerRole(session.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
  }

  if (pathname.startsWith('/admin')) {
    if (!isManagerRole(session.role)) {
      return NextResponse.redirect(new URL('/scan', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
}
