// app/api/messages/route.ts — Realtime messaging with Pusher

import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { pusher, CHANNELS, EVENTS } from '@/lib/pusher'

// ── GET: Fetch messages for a chat room ──────────────────────────────────────
export async function GET(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const userId = (session.user as any).id

    const { searchParams } = new URL(req.url)
    const chatRoomId = searchParams.get('roomId')
    const cursor = searchParams.get('cursor')
    const limit = 30

    if (!chatRoomId) return NextResponse.json({ error: 'Room ID required' }, { status: 400 })

    // Verify user is in the chat room
    const membership = await prisma.chatRoomMember.findUnique({
      where: { chatRoomId_userId: { chatRoomId, userId } },
    })
    if (!membership) return NextResponse.json({ error: 'Not a member of this chat room' }, { status: 403 })

    const messages = await prisma.message.findMany({
      where: {
        chatRoomId,
        ...(cursor ? { createdAt: { lt: new Date(cursor) } } : {}),
      },
      include: {
        sender: { include: { profile: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    })

    // Mark messages as read
    await prisma.message.updateMany({
      where: { chatRoomId, receiverId: userId, isRead: false },
      data: { isRead: true },
    })

    // Update last read timestamp
    await prisma.chatRoomMember.update({
      where: { chatRoomId_userId: { chatRoomId, userId } },
      data: { lastRead: new Date() },
    })

    return NextResponse.json({
      messages: messages.reverse(),
      nextCursor: messages.length === limit ? messages[0]?.createdAt.toISOString() : null,
    })
  } catch (err) {
    console.error('[MESSAGES GET]', err)
    return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 })
  }
}

// ── POST: Send a message ──────────────────────────────────────────────────────
export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const senderId = (session.user as any).id

    const { chatRoomId, content, attachment } = await req.json()

    if (!chatRoomId || !content?.trim()) {
      return NextResponse.json({ error: 'Room ID and content are required' }, { status: 400 })
    }

    // Verify membership
    const members = await prisma.chatRoomMember.findMany({
      where: { chatRoomId },
      include: { user: { include: { profile: true } } },
    })
    const isMember = members.some((m) => m.userId === senderId)
    if (!isMember) return NextResponse.json({ error: 'Not authorized to send messages here' }, { status: 403 })

    const receiverMember = members.find((m) => m.userId !== senderId)
    if (!receiverMember) return NextResponse.json({ error: 'Receiver not found' }, { status: 404 })

    // Create message
    const message = await prisma.message.create({
      data: {
        chatRoomId,
        senderId,
        receiverId: receiverMember.userId,
        content: content.trim(),
        attachment,
      },
      include: {
        sender: { include: { profile: true } },
      },
    })

    // Broadcast via Pusher
    await pusher.trigger(CHANNELS.chat(chatRoomId), EVENTS.NEW_MESSAGE, {
      id: message.id,
      content: message.content,
      senderId: message.senderId,
      senderName: `${message.sender.profile?.firstName} ${message.sender.profile?.lastName}`,
      senderAvatar: message.sender.profile?.avatar,
      createdAt: message.createdAt,
      attachment: message.attachment,
    })

    // Notification for receiver (if offline)
    await prisma.notification.create({
      data: {
        userId: receiverMember.userId,
        type: 'MESSAGE',
        title: 'New Message',
        message: `${message.sender.profile?.firstName}: ${content.slice(0, 50)}${content.length > 50 ? '...' : ''}`,
        data: { chatRoomId, messageId: message.id },
      },
    })

    return NextResponse.json({ success: true, message }, { status: 201 })
  } catch (err) {
    console.error('[MESSAGE POST]', err)
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 })
  }
}
