import { NextResponse } from 'next/server'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireManagerApiSession } from '@/lib/auth/require-manager-api'

const patchBody = z.object({
  qrSlug: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Use letters, numbers, underscores, and hyphens only')
    .optional(),
  title: z.string().min(1).max(200).optional(),
  benchmarkMins: z.coerce.number().int().min(1).max(480).optional(),
  sortOrder: z.coerce.number().int().optional(),
  blockIndex: z.union([z.coerce.number().int().min(0).max(63), z.null()]).optional(),
  floorCode: z.union([z.string().min(1).max(40), z.null()]).optional(),
  floorSortIndex: z.union([z.coerce.number().int(), z.null()]).optional(),
})

export async function PATCH(
  request: Request,
  context: { params: Promise<{ zoneId: string }> }
) {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  const { zoneId } = await context.params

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
  const data: Record<string, unknown> = {}
  if (d.qrSlug !== undefined) data.qrSlug = d.qrSlug.trim().toUpperCase()
  if (d.title !== undefined) data.title = d.title.trim()
  if (d.benchmarkMins !== undefined) data.benchmarkMins = d.benchmarkMins
  if (d.sortOrder !== undefined) data.sortOrder = d.sortOrder
  if (d.blockIndex !== undefined) data.blockIndex = d.blockIndex
  if (d.floorCode !== undefined) data.floorCode = d.floorCode
  if (d.floorSortIndex !== undefined) data.floorSortIndex = d.floorSortIndex

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
  }

  try {
    const zone = await prisma.zone.update({
      where: { id: zoneId },
      data,
    })
    return NextResponse.json({
      zone: {
        id: zone.id,
        buildingId: zone.buildingId,
        qrSlug: zone.qrSlug,
        title: zone.title,
        benchmarkMins: zone.benchmarkMins,
        sortOrder: zone.sortOrder,
        blockIndex: zone.blockIndex,
        floorCode: zone.floorCode,
        floorSortIndex: zone.floorSortIndex,
      },
    })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return NextResponse.json({ error: 'QR slug already exists' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Zone not found' }, { status: 404 })
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ zoneId: string }> }
) {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  const { zoneId } = await context.params

  try {
    await prisma.zone.delete({ where: { id: zoneId } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003') {
      return NextResponse.json(
        { error: 'Cannot delete zone while work logs still reference it' },
        { status: 409 }
      )
    }
    return NextResponse.json({ error: 'Zone not found' }, { status: 404 })
  }
}
