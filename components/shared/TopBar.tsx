'use client'
// components/shared/TopBar.tsx — Top navigation bar with notifications bell

import { useState, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { Bell, Sun, Moon, Search, X } from 'lucide-react'
import { useTheme } from 'next-themes'
import { formatDistanceToNow } from 'date-fns'
import { getPusherClient, CHANNELS, EVENTS } from '@/lib/pusher'
import Link from 'next/link'

interface Notification {
  id: string
  title: string
  message: string
  isRead: boolean
  createdAt: string
  type: string
  data?: any
}

export function TopBar() {
  const { data: session } = useSession()
  const { theme, setTheme } = useTheme()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const userId = (session?.user as any)?.id

  // Load notifications
  const loadNotifications = async () => {
    if (!userId) return
    setLoading(true)
    try {
      const res = await fetch('/api/notifications?limit=15')
      const data = await res.json()
      setNotifications(data.notifications ?? [])
      setUnreadCount(data.unreadCount ?? 0)
    } catch {}
    finally { setLoading(false) }
  }

  useEffect(() => { loadNotifications() }, [userId])

  // Realtime: subscribe to new notifications
  useEffect(() => {
    if (!userId) return
    const pusher = getPusherClient()
    const channel = pusher.subscribe(CHANNELS.notifications(userId))
    channel.bind(EVENTS.NEW_NOTIFICATION, (data: any) => {
      setUnreadCount((c) => c + 1)
      setNotifications((prev) => [{
        id: Date.now().toString(),
        title: data.title ?? 'New notification',
        message: data.message ?? '',
        isRead: false,
        createdAt: new Date().toISOString(),
        type: data.type ?? 'INFO',
      }, ...prev.slice(0, 14)])
    })
    return () => { channel.unbind_all(); pusher.unsubscribe(CHANNELS.notifications(userId)) }
  }, [userId])

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const markAllRead = async () => {
    await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ markAll: true }) })
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    setUnreadCount(0)
  }

  const notifHref = (n: Notification) => {
    const role = (session?.user as any)?.role?.toLowerCase() ?? 'student'
    switch (n.type) {
      case 'CONNECTION_REQUEST': return `/${role}/connections`
      case 'CONNECTION_ACCEPTED': return n.data?.chatRoomId ? `/${role}/chat/${n.data.chatRoomId}` : `/${role}/connections`
      case 'MESSAGE': return n.data?.chatRoomId ? `/${role}/chat/${n.data.chatRoomId}` : `/${role}/chat`
      case 'JOB_POSTED': return `/${role}/jobs`
      case 'EVENT_CREATED': return `/${role}/events`
      case 'COMPLAINT_UPDATE': return `/${role}/complaints`
      default: return `/${role}/notifications`
    }
  }

  return (
    <header className="h-16 bg-card border-b border-border px-6 flex items-center justify-between gap-4 sticky top-0 z-40">
      {/* Search bar */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            placeholder="Search users, jobs, events..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-secondary border border-border rounded-xl focus:outline-none focus:border-primary transition-colors"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-2 rounded-xl hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notifications */}
        <div className="relative" ref={dropdownRef}>
          <button onClick={() => { setOpen(!open); if (!open) loadNotifications() }}
            className="relative p-2 rounded-xl hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {open && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-card border border-border rounded-2xl shadow-xl overflow-hidden z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <h3 className="font-semibold text-sm">Notifications</h3>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} className="text-xs text-blue-500 hover:underline">
                      Mark all read
                    </button>
                  )}
                  <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-border">
                {notifications.length === 0 && (
                  <div className="px-4 py-8 text-center text-muted-foreground text-sm">
                    No notifications yet
                  </div>
                )}
                {notifications.map((n) => (
                  <Link key={n.id} href={notifHref(n)}
                    onClick={() => setOpen(false)}
                    className={`block px-4 py-3 hover:bg-accent transition-colors ${!n.isRead ? 'bg-blue-500/5' : ''}`}>
                    <div className="flex items-start gap-3">
                      <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${!n.isRead ? 'bg-blue-500' : 'bg-transparent'}`} />
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium truncate ${!n.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>
                          {n.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
              <div className="px-4 py-2 border-t border-border">
                <Link href={`/${(session?.user as any)?.role?.toLowerCase()}/notifications`}
                  onClick={() => setOpen(false)}
                  className="text-xs text-blue-500 hover:underline">
                  View all notifications →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Avatar */}
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-sm font-bold ml-1">
          {session?.user?.name?.[0]?.toUpperCase() ?? '?'}
        </div>
      </div>
    </header>
  )
}
