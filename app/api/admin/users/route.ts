// app/api/admin/users/route.ts — Admin user management

import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { sendApprovalEmail, sendAccountChangeEmail } from '@/lib/email'
import { pusher, CHANNELS, EVENTS } from '@/lib/pusher'

// ── GET: List all users with filters ─────────────────────────────────────────
export async function GET(req: Request) {
  try {
    const session = await auth()
    if (!session?.user || (session.user as any).role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') ?? '1')
    const limit = 20
    const role = searchParams.get('role')
    const status = searchParams.get('status')
    const search = searchParams.get('q')

    const where: any = { role: { not: 'ADMIN' } }
    if (role) where.role = role
    if (status) where.approvalStatus = status
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { profile: { firstName: { contains: search, mode: 'insensitive' } } },
        { profile: { lastName: { contains: search, mode: 'insensitive' } } },
      ]
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          profile: true,
          studentProfile: true,
          alumniProfile: true,
          _count: { select: { sentConnections: true, posts: true, complaints: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.user.count({ where }),
    ])

    return NextResponse.json({ users, total, pages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('[ADMIN USERS GET]', err)
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 })
  }
}

// ── PATCH: Approve / Reject / Deactivate user ─────────────────────────────────
export async function PATCH(req: Request) {
  try {
    const session = await auth()
    if (!session?.user || (session.user as any).role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { userId, action, reason } = await req.json()
    // action: 'approve' | 'reject' | 'deactivate' | 'activate' | 'verify-alumni'

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true, alumniProfile: true },
    })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    let updateData: any = {}
    let notificationTitle = ''
    let notificationMsg = ''

    switch (action) {
      case 'approve':
        updateData = { approvalStatus: 'APPROVED' }
        notificationTitle = 'Account Approved! 🎉'
        notificationMsg = 'Your account has been approved. You can now log in and access all features.'
        await sendApprovalEmail(user.email, true)
        break
      case 'reject':
        updateData = { approvalStatus: 'REJECTED' }
        notificationTitle = 'Account Registration Update'
        notificationMsg = reason ?? 'Your account registration has been rejected.'
        await sendApprovalEmail(user.email, false, reason)
        break
      case 'deactivate':
        updateData = { isActive: false }
        notificationTitle = 'Account Deactivated'
        notificationMsg = 'Your account has been deactivated. Contact admin for help.'
        await sendAccountChangeEmail(user.email, 'Your account has been deactivated by admin.')
        break
      case 'activate':
        updateData = { isActive: true }
        notificationTitle = 'Account Reactivated'
        notificationMsg = 'Your account has been reactivated. You can now log in.'
        break
      case 'verify-alumni':
        if (user.role !== 'ALUMNI') return NextResponse.json({ error: 'Not an alumni' }, { status: 400 })
        await prisma.alumniProfile.update({
          where: { userId },
          data: { isVerified: true, verifiedAt: new Date() },
        })
        notificationTitle = 'Alumni Verified ✅'
        notificationMsg = 'Your alumni status has been verified by the admin.'
        break
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    })

    // Create notification
    await prisma.notification.create({
      data: {
        userId,
        type: 'APPROVAL',
        title: notificationTitle,
        message: notificationMsg,
        data: { action },
      },
    })

    // Push realtime notification
    try {
      await pusher.trigger(CHANNELS.notifications(userId), EVENTS.NEW_NOTIFICATION, {
        title: notificationTitle,
        message: notificationMsg,
      })
    } catch { /* Pusher optional */ }

    return NextResponse.json({ success: true, user: updated })
  } catch (err) {
    console.error('[ADMIN USERS PATCH]', err)
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}
