// lib/pusher.ts  — Pusher server + client configuration

import Pusher from 'pusher'
import PusherJS from 'pusher-js'

// ─── Server-side Pusher ───────────────────────────────────────────────────────
export const pusher = new Pusher({
  appId: process.env.PUSHER_APP_ID!,
  key: process.env.PUSHER_KEY!,
  secret: process.env.PUSHER_SECRET!,
  cluster: process.env.PUSHER_CLUSTER!,
  useTLS: true,
})

// ─── Client-side Pusher instance ─────────────────────────────────────────────
// (Import this in client components)
let pusherClient: PusherJS | null = null

export function getPusherClient(): PusherJS {
  if (!pusherClient) {
    pusherClient = new PusherJS(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    })
  }
  return pusherClient
}

// ─── Channel helpers ──────────────────────────────────────────────────────────
export const CHANNELS = {
  /** Private chat channel for a given room ID */
  chat: (roomId: string) => `private-chat-${roomId}`,
  /** Notification channel for a specific user */
  notifications: (userId: string) => `private-notifications-${userId}`,
  /** Admin broadcast channel */
  admin: () => 'private-admin',
}

export const EVENTS = {
  NEW_MESSAGE: 'new-message',
  MESSAGE_READ: 'message-read',
  NEW_NOTIFICATION: 'new-notification',
  USER_ONLINE: 'user-online',
  USER_OFFLINE: 'user-offline',
}
