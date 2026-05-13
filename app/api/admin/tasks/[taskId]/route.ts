import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireManagerApiSession } from '@/lib/auth/require-manager-api'

const patchBody = z.object({
  title: z.string().min(1).max(300).optional(),
  sortOrder: z.coerce.number().int().optional(),
  floorCode: z.union([z.string().min(1).max(40), z.null()]).optional(),
  floorSortIndex: z.union([z.coerce.number().int(), z.null()]).optional(),
})

export async function PATCH(
  request: Request,
  context: { params: Promise<{ taskId: string }> }
) {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  const { taskId } = await context.params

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
  if (d.title !== undefined) data.title = d.title.trim()
  if (d.sortOrder !== undefined) data.sortOrder = d.sortOrder
  if (d.floorCode !== undefined) data.floorCode = d.floorCode
  if (d.floorSortIndex !== undefined) data.floorSortIndex = d.floorSortIndex

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
  }

  try {
    const task = await prisma.task.update({
      where: { id: taskId },
      data,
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
  } catch {
    return NextResponse.json({ error: 'Task not found' }, { status: 404 })
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ taskId: string }> }
) {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  const { taskId } = await context.params

  try {
    await prisma.task.delete({ where: { id: taskId } })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Task not found' }, { status: 404 })
  }
}
