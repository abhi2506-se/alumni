// app/(student)/dashboard/page.tsx — Student Dashboard

import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Users, Briefcase, MessageSquare, Calendar, Bell, TrendingUp, Search, Bot } from 'lucide-react'

export default async function StudentDashboard() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as any
  if (user.role !== 'STUDENT') redirect('/unauthorized')

  // Fetch dashboard data
  const [
    profile,
    pendingConnections,
    activeJobs,
    upcomingEvents,
    unreadNotifications,
    recentMessages,
  ] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: user.id } }),
    prisma.connection.count({ where: { receiverId: user.id, status: 'PENDING' } }),
    prisma.job.count({ where: { isActive: true } }),
    prisma.event.count({ where: { isPublished: true, startDate: { gte: new Date() } } }),
    prisma.notification.count({ where: { userId: user.id, isRead: false } }),
    prisma.message.findMany({
      where: { receiverId: user.id, isRead: false },
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { sender: { include: { profile: true } } },
    }),
  ])

  const stats = [
    { label: 'Connection Requests', value: pendingConnections, icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10', href: '/student/connections' },
    { label: 'Open Jobs', value: activeJobs, icon: Briefcase, color: 'text-emerald-500', bg: 'bg-emerald-500/10', href: '/student/jobs' },
    { label: 'Upcoming Events', value: upcomingEvents, icon: Calendar, color: 'text-orange-500', bg: 'bg-orange-500/10', href: '/student/events' },
    { label: 'Unread Notifications', value: unreadNotifications, icon: Bell, color: 'text-purple-500', bg: 'bg-purple-500/10', href: '/student/notifications' },
  ]

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Welcome back, {profile?.firstName ?? user.email?.split('@')[0]}! 👋
          </h1>
          <p className="text-muted-foreground mt-1">Here&apos;s what&apos;s happening on your network today.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/student/chat"
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-xl text-sm font-medium hover:bg-blue-600 transition-colors">
            <Bot className="w-4 h-4" />
            AI Assistant
          </Link>
          <Link href="/student/connections?tab=discover"
            className="flex items-center gap-2 px-4 py-2 bg-secondary border border-border rounded-xl text-sm font-medium hover:bg-accent transition-colors">
            <Search className="w-4 h-4" />
            Find Alumni
          </Link>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}
            className="bg-card border border-border rounded-2xl p-5 hover:shadow-md transition-all group">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center`}>
                <s.icon className={`w-5 h-5 ${s.color}`} />
              </div>
              <TrendingUp className="w-4 h-4 text-muted-foreground group-hover:text-blue-500 transition-colors" />
            </div>
            <p className="text-3xl font-black text-foreground">{s.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid md:grid-cols-3 gap-4">
        <Link href="/student/connections?tab=discover"
          className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl p-6 text-white hover:opacity-90 transition-opacity">
          <Users className="w-8 h-8 mb-3 opacity-80" />
          <h3 className="font-bold text-lg mb-1">Connect with Alumni</h3>
          <p className="text-sm opacity-80">Send connection requests to get mentored</p>
        </Link>
        <Link href="/student/jobs"
          className="bg-gradient-to-br from-emerald-500 to-teal-500 rounded-2xl p-6 text-white hover:opacity-90 transition-opacity">
          <Briefcase className="w-8 h-8 mb-3 opacity-80" />
          <h3 className="font-bold text-lg mb-1">Browse Jobs</h3>
          <p className="text-sm opacity-80">Explore opportunities posted by alumni</p>
        </Link>
        <Link href="/student/complaints/new"
          className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl p-6 text-white hover:opacity-90 transition-opacity">
          <MessageSquare className="w-8 h-8 mb-3 opacity-80" />
          <h3 className="font-bold text-lg mb-1">Raise a Complaint</h3>
          <p className="text-sm opacity-80">AI-powered complaint submission form</p>
        </Link>
      </div>

      {/* Recent unread messages */}
      {recentMessages.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-lg flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-blue-500" />
              Unread Messages
            </h2>
            <Link href="/student/chat" className="text-sm text-blue-500 hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {recentMessages.map((msg) => (
              <Link key={msg.id} href={`/student/chat/${msg.chatRoomId}`}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-accent transition-colors">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0">
                  {msg.sender.profile?.firstName?.[0] ?? '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">
                    {msg.sender.profile?.firstName} {msg.sender.profile?.lastName}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{msg.content}</p>
                </div>
                <div className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
