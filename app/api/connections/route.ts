// app/api/connections/route.ts — CRUD for connections between students & alumni

import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { pusher, CHANNELS, EVENTS } from '@/lib/pusher'
import { sendEmail } from '@/lib/email'

// ── GET: List connections for current user ────────────────────────────────────
export async function GET(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const userId = (session.user as any).id

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status') // PENDING | ACCEPTED | REJECTED | all

    const where: any = {
      OR: [{ senderId: userId }, { receiverId: userId }],
    }
    if (status && status !== 'all') where.status = status

    const connections = await prisma.connection.findMany({
      where,
      include: {
        sender: { include: { profile: true, alumniProfile: true, studentProfile: true } },
        receiver: { include: { profile: true, alumniProfile: true, studentProfile: true } },
        chatRoom: true,
      },
      orderBy: { updatedAt: 'desc' },
    })

    return NextResponse.json({ connections })
  } catch (err) {
    console.error('[CONNECTIONS GET]', err)
    return NextResponse.json({ error: 'Failed to fetch connections' }, { status: 500 })
  }
}

// ── POST: Send a connection request ──────────────────────────────────────────
export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const senderId = (session.user as any).id
    const senderRole = (session.user as any).role

    if (senderRole !== 'STUDENT') {
      return NextResponse.json({ error: 'Only students can send connection requests' }, { status: 403 })
    }

    const { receiverId, message } = await req.json()
    if (!receiverId) return NextResponse.json({ error: 'Receiver ID is required' }, { status: 400 })
    if (senderId === receiverId) return NextResponse.json({ error: 'Cannot connect with yourself' }, { status: 400 })

    // Verify receiver is an alumni
    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      include: { profile: true },
    })
    if (!receiver || receiver.role !== 'ALUMNI') {
      return NextResponse.json({ error: 'Can only connect with alumni' }, { status: 400 })
    }

    // Check for existing connection
    const existing = await prisma.connection.findFirst({
      where: {
        OR: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId },
        ],
      },
    })
    if (existing) {
      return NextResponse.json({ error: 'Connection already exists', status: existing.status }, { status: 409 })
    }

    // Create connection request
    const connection = await prisma.connection.create({
      data: { senderId, receiverId, message, status: 'PENDING' },
      include: {
        sender: { include: { profile: true } },
        receiver: { include: { profile: true } },
      },
    })

    // Notify receiver via Pusher
    await pusher.trigger(CHANNELS.notifications(receiverId), EVENTS.NEW_NOTIFICATION, {
      type: 'CONNECTION_REQUEST',
      message: `${connection.sender.profile?.firstName} sent you a connection request`,
      connectionId: connection.id,
    })

    // Create DB notification
    await prisma.notification.create({
      data: {
        userId: receiverId,
        type: 'CONNECTION_REQUEST',
        title: 'New Connection Request',
        message: `${connection.sender.profile?.firstName} ${connection.sender.profile?.lastName} wants to connect with you`,
        data: { connectionId: connection.id, senderId },
      },
    })

    return NextResponse.json({ success: true, connection }, { status: 201 })
  } catch (err) {
    console.error('[CONNECTION POST]', err)
    return NextResponse.json({ error: 'Failed to send connection request' }, { status: 500 })
  }
}

// ── PATCH: Accept or reject a connection ─────────────────────────────────────
export async function PATCH(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const userId = (session.user as any).id

    const { connectionId, action } = await req.json() // action: 'accept' | 'reject'

    const connection = await prisma.connection.findUnique({
      where: { id: connectionId },
      include: { sender: { include: { profile: true } }, receiver: { include: { profile: true } } },
    })

    if (!connection) return NextResponse.json({ error: 'Connection not found' }, { status: 404 })
    if (connection.receiverId !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    if (connection.status !== 'PENDING') return NextResponse.json({ error: 'Connection is not pending' }, { status: 400 })

    const newStatus = action === 'accept' ? 'ACCEPTED' : 'REJECTED'

    const updated = await prisma.$transaction(async (tx) => {
      const conn = await tx.connection.update({
        where: { id: connectionId },
        data: { status: newStatus },
      })

      // If accepted, create chat room
      if (newStatus === 'ACCEPTED') {
        const chatRoom = await tx.chatRoom.create({
          data: {
            connectionId,
            members: {
              create: [
                { userId: connection.senderId },
                { userId: connection.receiverId },
              ],
            },
          },
        })

        // Notify sender
        await tx.notification.create({
          data: {
            userId: connection.senderId,
            type: 'CONNECTION_ACCEPTED',
            title: 'Connection Accepted! 🎉',
            message: `${connection.receiver.profile?.firstName} accepted your connection request. You can now chat!`,
            data: { connectionId, chatRoomId: chatRoom.id },
          },
        })

        await pusher.trigger(CHANNELS.notifications(connection.senderId), EVENTS.NEW_NOTIFICATION, {
          type: 'CONNECTION_ACCEPTED',
          message: `${connection.receiver.profile?.firstName} accepted your connection request!`,
          chatRoomId: chatRoom.id,
        })
      }

      return conn
    })

    return NextResponse.json({ success: true, connection: updated })
  } catch (err) {
    console.error('[CONNECTION PATCH]', err)
    return NextResponse.json({ error: 'Failed to update connection' }, { status: 500 })
  }
}
