// app/api/events/route.ts — Events CRUD

import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const eventSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(10),
  type: z.enum(['seminar', 'workshop', 'reunion', 'webinar', 'hackathon', 'other']),
  venue: z.string().optional(),
  isOnline: z.boolean().default(false),
  meetLink: z.string().optional(),
  startDate: z.string().transform((d) => new Date(d)),
  endDate: z.string().optional().transform((d) => (d ? new Date(d) : undefined)),
  maxAttendees: z.number().optional(),
  isPublished: z.boolean().default(true),
})

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') ?? '1')
    const limit = 12
    const type = searchParams.get('type')
    const upcoming = searchParams.get('upcoming') === 'true'

    const where: any = { isPublished: true }
    if (type) where.type = type
    if (upcoming) where.startDate = { gte: new Date() }

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        include: {
          creator: { include: { profile: true } },
          _count: { select: { attendees: true } },
        },
        orderBy: { startDate: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.event.count({ where }),
    ])

    // Check registration status for logged-in users
    const session = await auth()
    const userId = (session?.user as any)?.id

    let eventsWithStatus = events as any[]
    if (userId) {
      const registrations = await prisma.eventAttendee.findMany({
        where: { userId, eventId: { in: events.map((e) => e.id) } },
        select: { eventId: true },
      })
      const regSet = new Set(registrations.map((r) => r.eventId))
      eventsWithStatus = events.map((e) => ({ ...e, isRegistered: regSet.has(e.id) }))
    }

    return NextResponse.json({ events: eventsWithStatus, total, pages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('[EVENTS GET]', err)
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if ((session.user as any).role !== 'ADMIN') {
      return NextResponse.json({ error: 'Only admins can create events' }, { status: 403 })
    }

    const body = await req.json()
    const data = eventSchema.parse(body)

    const event = await prisma.event.create({
      data: { ...data, creatorId: (session.user as any).id },
    })

    // Notify all approved users
    const users = await prisma.user.findMany({
      where: { approvalStatus: 'APPROVED', isActive: true, role: { not: 'ADMIN' } },
      select: { id: true },
      take: 200,
    })
    await prisma.notification.createMany({
      data: users.map((u) => ({
        userId: u.id,
        type: 'EVENT_CREATED' as const,
        title: 'New Event',
        message: `${data.title} — ${data.type} on ${data.startDate.toLocaleDateString()}`,
        data: { eventId: event.id },
      })),
    })

    return NextResponse.json({ success: true, event }, { status: 201 })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 })
    }
    console.error('[EVENTS POST]', err)
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 })
  }
}

// Register/unregister for an event
export async function PATCH(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const userId = (session.user as any).id

    const { eventId, action } = await req.json() // action: 'register' | 'unregister'

    const event = await prisma.event.findUnique({ where: { id: eventId } })
    if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 })

    if (action === 'register') {
      const existing = await prisma.eventAttendee.findUnique({
        where: { eventId_userId: { eventId, userId } },
      })
      if (existing) return NextResponse.json({ error: 'Already registered' }, { status: 409 })

      if (event.maxAttendees) {
        const count = await prisma.eventAttendee.count({ where: { eventId } })
        if (count >= event.maxAttendees) {
          return NextResponse.json({ error: 'Event is full' }, { status: 400 })
        }
      }

      await prisma.eventAttendee.create({ data: { eventId, userId } })
      return NextResponse.json({ success: true, registered: true })
    } else {
      await prisma.eventAttendee.deleteMany({ where: { eventId, userId } })
      return NextResponse.json({ success: true, registered: false })
    }
  } catch (err) {
    console.error('[EVENTS PATCH]', err)
    return NextResponse.json({ error: 'Failed to update registration' }, { status: 500 })
  }
}
