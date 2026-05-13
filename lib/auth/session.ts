import { cookies } from 'next/headers'
import { verifySessionToken, type SessionPayload } from '@/lib/auth/jwt'

export const SESSION_COOKIE = 'condoclean_session'

export async function getSession(): Promise<SessionPayload | null> {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (!token) return null
  return verifySessionToken(token)
}
