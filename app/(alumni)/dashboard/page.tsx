// app/(alumni)/dashboard/page.tsx — Alumni Dashboard

import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Users, Briefcase, MessageSquare, Calendar, TrendingUp, Plus, Star } from 'lucide-react'

export default async function AlumniDashboard() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as any
  if (user.role !== 'ALUMNI') redirect('/unauthorized')

  const [profile, alumniProfile, pendingRequests, myJobs, unreadMessages, upcomingEvents] =
    await Promise.all([
      prisma.profile.findUnique({ where: { userId: user.id } }),
      prisma.alumniProfile.findUnique({ where: { userId: user.id } }),
      prisma.connection.count({ where: { receiverId: user.id, status: 'PENDING' } }),
      prisma.job.count({ where: { posterId: user.id, isActive: true } }),
      prisma.message.count({ where: { receiverId: user.id, isRead: false } }),
      prisma.event.count({ where: { isPublished: true, startDate: { gte: new Date() } } }),
    ])

  const stats = [
    { label: 'Pending Requests', value: pendingRequests, icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10', href: '/alumni/connections' },
    { label: 'My Job Posts', value: myJobs, icon: Briefcase, color: 'text-emerald-500', bg: 'bg-emerald-500/10', href: '/alumni/jobs' },
    { label: 'Unread Messages', value: unreadMessages, icon: MessageSquare, color: 'text-purple-500', bg: 'bg-purple-500/10', href: '/alumni/chat' },
    { label: 'Upcoming Events', value: upcomingEvents, icon: Calendar, color: 'text-orange-500', bg: 'bg-orange-500/10', href: '/alumni/events' },
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-bold">Welcome, {profile?.firstName}! 👋</h1>
            {alumniProfile?.isVerified && (
              <span className="flex items-center gap-1 text-xs px-2.5 py-1 bg-emerald-500/10 text-emerald-600 rounded-full font-semibold">
                <Star className="w-3 h-3" /> Verified Alumni
              </span>
            )}
          </div>
          <p className="text-muted-foreground">
            {alumniProfile?.designation && alumniProfile?.company
              ? `${alumniProfile.designation} at ${alumniProfile.company}`
              : 'Update your profile to show your current role.'}
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/alumni/jobs/new"
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl text-sm font-medium hover:bg-emerald-600 transition-colors">
            <Plus className="w-4 h-4" /> Post a Job
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}
            className="bg-card border border-border rounded-2xl p-5 hover:shadow-md transition-all group">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center`}>
                <s.icon className={`w-5 h-5 ${s.color}`} />
              </div>
              <TrendingUp className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-3xl font-black">{s.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid md:grid-cols-3 gap-4">
        <Link href="/alumni/connections" className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl p-6 text-white hover:opacity-90 transition-opacity">
          <Users className="w-8 h-8 mb-3 opacity-80" />
          <h3 className="font-bold text-lg mb-1">Review Requests</h3>
          <p className="text-sm opacity-80">{pendingRequests} student{pendingRequests !== 1 ? 's' : ''} want to connect</p>
        </Link>
        <Link href="/alumni/posts/new" className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl p-6 text-white hover:opacity-90 transition-opacity">
          <MessageSquare className="w-8 h-8 mb-3 opacity-80" />
          <h3 className="font-bold text-lg mb-1">Share an Update</h3>
          <p className="text-sm opacity-80">Post career milestones or tips for students</p>
        </Link>
        <Link href="/alumni/profile" className="bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl p-6 text-white hover:opacity-90 transition-opacity">
          <Star className="w-8 h-8 mb-3 opacity-80" />
          <h3 className="font-bold text-lg mb-1">My Profile</h3>
          <p className="text-sm opacity-80">Keep your profile updated for students to find you</p>
        </Link>
      </div>

      {/* Profile completeness */}
      {(!alumniProfile?.company || !alumniProfile?.skills?.length) && (
        <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-2xl p-6">
          <h3 className="font-bold text-yellow-600 mb-2">Complete your profile</h3>
          <p className="text-sm text-muted-foreground mb-4">
            A complete profile helps students find and connect with you more easily. Add your current role, skills, and bio.
          </p>
          <Link href="/alumni/profile" className="text-sm text-yellow-600 font-medium hover:underline">
            Update profile →
          </Link>
        </div>
      )}
    </div>
  )
}
