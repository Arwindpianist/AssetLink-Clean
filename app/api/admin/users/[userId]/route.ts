import { NextResponse } from 'next/server'
import { z } from 'zod'
import { Prisma, UserRole } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { hashPassword } from '@/lib/auth/password'
import { requireManagerApiSession } from '@/lib/auth/require-manager-api'

const roleSchema = z.nativeEnum(UserRole)

const patchBody = z.object({
  name: z.string().min(1).max(200).optional(),
  role: roleSchema.optional(),
  buildingId: z.string().min(1).nullable().optional(),
  password: z.string().min(8).max(128).optional(),
})

export async function PATCH(
  request: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  const { userId } = await context.params

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = patchBody.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload', details: parsed.error.flatten() }, { status: 400 })
  }

  const d = parsed.data
  const data: { name?: string; role?: UserRole; buildingId?: string | null; passwordHash?: string } = {}

  if (d.name !== undefined) data.name = d.name.trim()
  if (d.role !== undefined) data.role = d.role
  if (d.buildingId !== undefined) {
    if (d.buildingId === null) {
      data.buildingId = null
    } else {
      const b = await prisma.building.findUnique({ where: { id: d.buildingId } })
      if (!b) {
        return NextResponse.json({ error: 'Building not found' }, { status: 400 })
      }
      data.buildingId = d.buildingId
    }
  }
  if (d.password !== undefined && d.password.length > 0) {
    data.passwordHash = await hashPassword(d.password)
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
  }

  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data,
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
      return NextResponse.json({ error: 'Email conflict' }, { status: 409 })
    }
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  const { userId } = await context.params

  if (userId === auth.session.sub) {
    return NextResponse.json({ error: 'You cannot delete your own account' }, { status: 400 })
  }

  try {
    await prisma.user.delete({ where: { id: userId } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === 'P2003') {
        return NextResponse.json(
          { error: 'Cannot delete user while work logs or other records still reference them' },
          { status: 409 }
        )
      }
      if (e.code === 'P2025') {
        return NextResponse.json({ error: 'User not found' }, { status: 404 })
      }
    }
    throw e
  }
}
