// app/api/complaints/route.ts — CRUD for complaints with AI classification

import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { classifyComplaint } from '@/lib/ai'
import { pusher, CHANNELS, EVENTS } from '@/lib/pusher'

// ── GET: List complaints ──────────────────────────────────────────────────────
export async function GET(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const userId = (session.user as any).id
    const role = (session.user as any).role

    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') ?? '1')
    const limit = 20
    const skip = (page - 1) * limit

    const where: any = role === 'ADMIN' ? {} : { userId }

    // Filters for admin
    if (role === 'ADMIN') {
      const status = searchParams.get('status')
      const priority = searchParams.get('priority')
      const category = searchParams.get('category')
      if (status) where.status = status
      if (priority) where.priority = priority
      if (category) where.category = category
    }

    const [complaints, total] = await Promise.all([
      prisma.complaint.findMany({
        where,
        include: {
          user: { include: { profile: true } },
          replies: { include: { user: { include: { profile: true } } }, orderBy: { createdAt: 'asc' } },
        },
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      prisma.complaint.count({ where }),
    ])

    return NextResponse.json({ complaints, total, pages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('[COMPLAINTS GET]', err)
    return NextResponse.json({ error: 'Failed to fetch complaints' }, { status: 500 })
  }
}

// ── POST: Submit new complaint (AI-classified) ────────────────────────────────
export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const userId = (session.user as any).id

    const { subject, description, attachments = [] } = await req.json()

    if (!subject?.trim() || !description?.trim()) {
      return NextResponse.json({ error: 'Subject and description are required' }, { status: 400 })
    }

    // ── AI Classification (non-blocking — fallback if it fails) ──────────────
    let aiAnalysis = null
    let category: any = 'OTHER'
    let priority: any = 'MEDIUM'

    try {
      const classified = await classifyComplaint(subject, description)
      category = classified.category
      priority = classified.priority
      aiAnalysis = JSON.stringify(classified)
    } catch {
      // AI failed, use defaults — complaint still goes through
      console.warn('[COMPLAINTS] AI classification failed, using defaults')
    }

    const complaint = await prisma.complaint.create({
      data: {
        userId,
        subject,
        description,
        category,
        priority,
        aiAnalysis,
        attachments,
      },
      include: {
        user: { include: { profile: true } },
      },
    })

    // Notify admins
    const admins = await prisma.user.findMany({ where: { role: 'ADMIN' } })
    await Promise.all(
      admins.map(async (admin) => {
        await prisma.notification.create({
          data: {
            userId: admin.id,
            type: 'COMPLAINT_UPDATE',
            title: `New ${priority} Complaint`,
            message: `${complaint.user.profile?.firstName}: ${subject}`,
            data: { complaintId: complaint.id, priority, category },
          },
        })
        await pusher.trigger(CHANNELS.notifications(admin.id), EVENTS.NEW_NOTIFICATION, {
          type: 'NEW_COMPLAINT',
          priority,
          message: `New ${priority} complaint: ${subject}`,
        })
      })
    )

    return NextResponse.json({ success: true, complaint, aiClassification: { category, priority } }, { status: 201 })
  } catch (err) {
    console.error('[COMPLAINT POST]', err)
    return NextResponse.json({ error: 'Failed to submit complaint' }, { status: 500 })
  }
}

// ── PATCH: Update complaint status (admin only) ───────────────────────────────
export async function PATCH(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if ((session.user as any).role !== 'ADMIN') return NextResponse.json({ error: 'Admin only' }, { status: 403 })

    const { id, status, reply } = await req.json()

    const complaint = await prisma.$transaction(async (tx) => {
      const updated = await tx.complaint.update({
        where: { id },
        data: {
          status,
          ...(status === 'RESOLVED' ? { resolvedAt: new Date() } : {}),
        },
        include: { user: { include: { profile: true } } },
      })

      if (reply) {
        await tx.complaintReply.create({
          data: {
            complaintId: id,
            userId: (session.user as any).id,
            message: reply,
          },
        })
      }

      await tx.notification.create({
        data: {
          userId: updated.userId,
          type: 'COMPLAINT_UPDATE',
          title: 'Complaint Updated',
          message: `Your complaint "${updated.subject}" has been updated to: ${status}`,
          data: { complaintId: id, status },
        },
      })

      return updated
    })

    return NextResponse.json({ success: true, complaint })
  } catch (err) {
    console.error('[COMPLAINT PATCH]', err)
    return NextResponse.json({ error: 'Failed to update complaint' }, { status: 500 })
  }
}
