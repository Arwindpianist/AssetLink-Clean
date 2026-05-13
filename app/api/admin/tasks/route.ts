import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireManagerApiSession } from '@/lib/auth/require-manager-api'

const createBody = z.object({
  zoneId: z.string().min(1),
  title: z.string().min(1).max(300),
  sortOrder: z.coerce.number().int().optional().default(0),
  floorCode: z.union([z.string().min(1).max(40), z.null()]).optional(),
  floorSortIndex: z.union([z.coerce.number().int(), z.null()]).optional(),
})

export async function GET(request: Request) {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const zoneId = searchParams.get('zoneId')
  if (!zoneId) {
    return NextResponse.json({ error: 'zoneId query required' }, { status: 400 })
  }

  const tasks = await prisma.task.findMany({
    where: { zoneId },
    orderBy: { sortOrder: 'asc' },
    include: {
      zone: { select: { id: true, title: true, buildingId: true } },
    },
  })

  return NextResponse.json({
    tasks: tasks.map((t) => ({
      id: t.id,
      zoneId: t.zoneId,
      zoneTitle: t.zone.title,
      buildingId: t.zone.buildingId,
      title: t.title,
      sortOrder: t.sortOrder,
      floorCode: t.floorCode,
      floorSortIndex: t.floorSortIndex,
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
  const zone = await prisma.zone.findUnique({ where: { id: d.zoneId } })
  if (!zone) {
    return NextResponse.json({ error: 'Zone not found' }, { status: 400 })
  }

  const task = await prisma.task.create({
    data: {
      zoneId: d.zoneId,
      title: d.title.trim(),
      sortOrder: d.sortOrder,
      ...(d.floorCode !== undefined ? { floorCode: d.floorCode } : {}),
      ...(d.floorSortIndex !== undefined ? { floorSortIndex: d.floorSortIndex } : {}),
    },
  })

  return NextResponse.json({
    task: {
      id: task.id,
      zoneId: task.zoneId,
      title: task.title,
      sortOrder: task.sortOrder,
      floorCode: task.floorCode,
      floorSortIndex: task.floorSortIndex,
    },
  })
}
