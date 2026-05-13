import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth/session'
import type { SessionPayload } from '@/lib/auth/jwt'
import { isManagerRole } from '@/lib/auth/roles'

export type ManagerSessionResult =
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse }

export async function requireManagerApiSession(): Promise<ManagerSessionResult> {
  const session = await getSession()
  if (!session) {
    return { ok: false, response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  if (!isManagerRole(session.role)) {
    return { ok: false, response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  }
  return { ok: true, session }
}
