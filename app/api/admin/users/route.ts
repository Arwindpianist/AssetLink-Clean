import { NextResponse } from 'next/server'
import { z } from 'zod'
import { Prisma, UserRole } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { hashPassword } from '@/lib/auth/password'
import { requireManagerApiSession } from '@/lib/auth/require-manager-api'

const roleSchema = z.nativeEnum(UserRole)

const createBody = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
  name: z.string().min(1).max(200),
  role: roleSchema,
  buildingId: z.string().min(1).nullable().optional(),
})

export async function GET() {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  const users = await prisma.user.findMany({
    orderBy: { email: 'asc' },
    include: {
      building: { select: { id: true, name: true } },
    },
  })

  return NextResponse.json({
    users: users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      buildingId: u.buildingId,
      buildingName: u.building?.name ?? null,
      updatedAt: u.updatedAt.toISOString(),
    })),
  })
}

export async function POST(request: Request) {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = createBody.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload', details: parsed.error.flatten() }, { status: 400 })
  }

  const d = parsed.data
  const email = d.email.trim().toLowerCase()

  if (d.buildingId) {
    const b = await prisma.building.findUnique({ where: { id: d.buildingId } })
    if (!b) {
      return NextResponse.json({ error: 'Building not found' }, { status: 400 })
    }
  }

  const passwordHash = await hashPassword(d.password)

  try {
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: d.name.trim(),
        role: d.role,
        buildingId: d.buildingId ?? null,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        buildingId: true,
      },
    })
    return NextResponse.json({ user })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return NextResponse.json({ error: 'Email already in use' }, { status: 409 })
    }
    throw e
  }
}
