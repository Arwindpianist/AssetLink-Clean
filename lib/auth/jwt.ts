import { SignJWT, jwtVerify } from 'jose'

export type SessionPayload = {
  sub: string
  email: string
  name: string
  role: string
}

function getSecretBytes(): Uint8Array | null {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 16) return null
  return new TextEncoder().encode(secret)
}

function requireSecretBytes(): Uint8Array {
  const bytes = getSecretBytes()
  if (!bytes) {
    throw new Error('SESSION_SECRET must be set and at least 16 characters')
  }
  return bytes
}

export async function signSessionToken(
  payload: SessionPayload,
  maxAgeSeconds: number
): Promise<string> {
  return new SignJWT({ email: payload.email, name: payload.name, role: payload.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${maxAgeSeconds}s`)
    .sign(requireSecretBytes())
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  const secret = getSecretBytes()
  if (!secret) return null
  try {
    const { payload } = await jwtVerify(token, secret)
    const sub = typeof payload.sub === 'string' ? payload.sub : null
    const email = typeof payload.email === 'string' ? payload.email : null
    const name = typeof payload.name === 'string' ? payload.name : null
    const role = typeof payload.role === 'string' ? payload.role : null
    if (!sub || !email || !name || !role) return null
    return { sub, email, name, role }
  } catch {
    return null
  }
}
