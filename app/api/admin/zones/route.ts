import { NextResponse } from 'next/server'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireManagerApiSession } from '@/lib/auth/require-manager-api'

const createBody = z.object({
  buildingId: z.string().min(1),
  qrSlug: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Use letters, numbers, underscores, and hyphens only'),
  title: z.string().min(1).max(200),
  benchmarkMins: z.coerce.number().int().min(1).max(480),
  sortOrder: z.coerce.number().int().optional().default(0),
  blockIndex: z.union([z.coerce.number().int().min(0).max(63), z.null()]).optional(),
  floorCode: z.union([z.string().min(1).max(40), z.null()]).optional(),
  floorSortIndex: z.union([z.coerce.number().int(), z.null()]).optional(),
})

export async function GET(request: Request) {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const buildingId = searchParams.get('buildingId')
  const includeTasks = searchParams.get('includeTasks') === '1'

  const zones = await prisma.zone.findMany({
    where: buildingId ? { buildingId } : undefined,
    orderBy: [{ buildingId: 'asc' }, { sortOrder: 'asc' }],
    include: {
      building: { select: { id: true, name: true } },
      _count: { select: { tasks: true } },
      ...(includeTasks
        ? {
            tasks: {
              orderBy: { sortOrder: 'asc' },
              select: { id: true, title: true, sortOrder: true, floorCode: true, floorSortIndex: true },
            },
          }
        : {}),
    },
  })

  return NextResponse.json({
    zones: zones.map((z) => ({
      id: z.id,
      buildingId: z.buildingId,
      buildingName: z.building.name,
      qrSlug: z.qrSlug,
      title: z.title,
      benchmarkMins: z.benchmarkMins,
      sortOrder: z.sortOrder,
      blockIndex: z.blockIndex ?? null,
      floorCode: z.floorCode ?? null,
      floorSortIndex: z.floorSortIndex ?? null,
      taskCount: z._count.tasks,
      ...(includeTasks && 'tasks' in z && Array.isArray(z.tasks)
        ? {
            tasks: z.tasks.map((t) => ({
              id: t.id,
              title: t.title,
              sortOrder: t.sortOrder,
              floorCode: t.floorCode,
              floorSortIndex: t.floorSortIndex,
            })),
          }
        : {}),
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
  const building = await prisma.building.findUnique({ where: { id: d.buildingId } })
  if (!building) {
    return NextResponse.json({ error: 'Building not found' }, { status: 400 })
  }

  try {
    const zone = await prisma.zone.create({
      data: {
        buildingId: d.buildingId,
        qrSlug: d.qrSlug.trim().toUpperCase(),
        title: d.title.trim(),
        benchmarkMins: d.benchmarkMins,
        sortOrder: d.sortOrder,
        ...(d.blockIndex !== undefined ? { blockIndex: d.blockIndex } : {}),
        ...(d.floorCode !== undefined ? { floorCode: d.floorCode } : {}),
        ...(d.floorSortIndex !== undefined ? { floorSortIndex: d.floorSortIndex } : {}),
      },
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
    throw e
  }
}
