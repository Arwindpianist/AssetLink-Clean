import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth/session'

const postSchema = z.object({
  zoneId: z.string().min(1),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  durationMins: z.number().int().min(0),
  completedTaskIds: z.array(z.string().min(1)),
  geofenceStatus: z.enum(['VALID', 'INVALID', 'ERROR', 'PENDING']),
  scanLat: z.number().optional(),
  scanLng: z.number().optional(),
  distanceMeters: z.number().int().optional(),
})

export async function GET() {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const logs = await prisma.workLog.findMany({
    take: 200,
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, name: true } },
      zone: { select: { id: true, title: true, benchmarkMins: true, buildingId: true } },
    },
  })

  const payload = logs.map((log) => ({
    id: log.id,
    userId: log.userId,
    userName: log.user.name,
    zoneId: log.zoneId,
    zoneName: log.zone.title,
    buildingId: log.zone.buildingId,
    benchmarkMins: log.zone.benchmarkMins,
    startTime: log.startTime.toISOString(),
    endTime: log.endTime?.toISOString() ?? null,
    durationMins: log.durationMins,
    completedTasks: log.completedTaskIds,
    geofenceStatus: log.geofenceStatus as 'VALID' | 'INVALID' | 'ERROR' | 'PENDING',
    auditStatus: log.auditStatus,
    isSynced: true,
  }))

  return NextResponse.json({ logs: payload })
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = postSchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid work log payload' }, { status: 400 })
  }

  const body = parsed.data

  const zone = await prisma.zone.findUnique({
    where: { id: body.zoneId },
    include: { tasks: true },
  })

  if (!zone) {
    return NextResponse.json({ error: 'Zone not found' }, { status: 404 })
  }

  const validTaskIds = new Set(zone.tasks.map((t) => t.id))
  const allKnown = body.completedTaskIds.every((id) => validTaskIds.has(id))
  if (!allKnown) {
    return NextResponse.json({ error: 'Unknown task id in completion list' }, { status: 400 })
  }

  const auditStatus = body.geofenceStatus === 'VALID' ? 'VALID' : 'FLAGGED'

  const created = await prisma.workLog.create({
    data: {
      zoneId: body.zoneId,
      userId: session.sub,
      startTime: new Date(body.startTime),
      endTime: new Date(body.endTime),
      durationMins: body.durationMins,
      geofenceStatus: body.geofenceStatus,
      auditStatus,
      completedTaskIds: body.completedTaskIds,
      scanLat: body.scanLat,
      scanLng: body.scanLng,
      distanceMeters: body.distanceMeters,
    },
    include: {
      user: { select: { name: true } },
      zone: { select: { title: true, benchmarkMins: true, buildingId: true } },
    },
  })

  return NextResponse.json({
    log: {
      id: created.id,
      userId: created.userId,
      userName: created.user.name,
      zoneId: created.zoneId,
      zoneName: created.zone.title,
      buildingId: created.zone.buildingId,
      benchmarkMins: created.zone.benchmarkMins,
      startTime: created.startTime.toISOString(),
      endTime: created.endTime?.toISOString() ?? null,
      durationMins: created.durationMins,
      completedTasks: created.completedTaskIds,
      geofenceStatus: created.geofenceStatus as 'VALID' | 'INVALID' | 'ERROR' | 'PENDING',
      auditStatus: created.auditStatus,
      isSynced: true,
    },
  })
}
