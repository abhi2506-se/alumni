// app/(admin)/dashboard/page.tsx — Admin Dashboard with Analytics

import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Users, GraduationCap, Briefcase, Calendar, AlertCircle, MessageSquare, TrendingUp, Clock, CheckCircle, XCircle, BookOpen } from 'lucide-react'

export default async function AdminDashboard() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as any
  if (user.role !== 'ADMIN') redirect('/unauthorized')

  // ── Parallel analytics queries ────────────────────────────────────────────
  const [
    totalUsers, pendingUsers, totalStudents, totalAlumni,
    totalJobs, activeJobs, totalEvents, upcomingEvents,
    openComplaints, resolvedComplaints, urgentComplaints,
    totalMessages, totalConnections, recentActivity,
  ] = await Promise.all([
    prisma.user.count({ where: { role: { not: 'ADMIN' } } }),
    prisma.user.count({ where: { approvalStatus: 'PENDING' } }),
    prisma.user.count({ where: { role: 'STUDENT' } }),
    prisma.user.count({ where: { role: 'ALUMNI' } }),
    prisma.job.count(),
    prisma.job.count({ where: { isActive: true } }),
    prisma.event.count(),
    prisma.event.count({ where: { startDate: { gte: new Date() }, isPublished: true } }),
    prisma.complaint.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    prisma.complaint.count({ where: { status: 'RESOLVED' } }),
    prisma.complaint.count({ where: { priority: 'URGENT', status: { not: 'RESOLVED' } } }),
    prisma.message.count(),
    prisma.connection.count({ where: { status: 'ACCEPTED' } }),
    prisma.user.findMany({
      where: { role: { not: 'ADMIN' } },
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: { profile: true },
    }),
  ])

  const statCards = [
    { title: 'Total Users', value: totalUsers, sub: `${pendingUsers} pending`, icon: Users, color: 'blue', href: '/admin/users' },
    { title: 'Students', value: totalStudents, sub: 'Registered', icon: BookOpen, color: 'indigo', href: '/admin/users?role=STUDENT' },
    { title: 'Alumni', value: totalAlumni, sub: 'Registered', icon: GraduationCap, color: 'emerald', href: '/admin/users?role=ALUMNI' },
    { title: 'Active Jobs', value: activeJobs, sub: `${totalJobs} total`, icon: Briefcase, color: 'orange', href: '/admin/jobs' },
    { title: 'Events', value: upcomingEvents, sub: 'Upcoming', icon: Calendar, color: 'purple', href: '/admin/events' },
    { title: 'Complaints', value: openComplaints, sub: `${urgentComplaints} urgent`, icon: AlertCircle, color: urgentComplaints > 0 ? 'red' : 'yellow', href: '/admin/complaints' },
    { title: 'Connections', value: totalConnections, sub: 'Active pairs', icon: MessageSquare, color: 'teal', href: '/admin/users' },
    { title: 'Messages', value: totalMessages, sub: 'Total exchanged', icon: TrendingUp, color: 'pink', href: '/admin/users' },
  ]

  const colorMap: Record<string, string> = {
    blue: 'bg-blue-500/10 text-blue-600',
    indigo: 'bg-indigo-500/10 text-indigo-600',
    emerald: 'bg-emerald-500/10 text-emerald-600',
    orange: 'bg-orange-500/10 text-orange-600',
    purple: 'bg-purple-500/10 text-purple-600',
    red: 'bg-red-500/10 text-red-600',
    yellow: 'bg-yellow-500/10 text-yellow-600',
    teal: 'bg-teal-500/10 text-teal-600',
    pink: 'bg-pink-500/10 text-pink-600',
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-black text-foreground">Admin Dashboard 🎓</h1>
          <p className="text-muted-foreground mt-1">Monitor and manage your Alumni Portal ecosystem.</p>
        </div>
        {pendingUsers > 0 && (
          <Link href="/admin/users?status=PENDING"
            className="flex items-center gap-2 px-4 py-2 bg-yellow-500/10 border border-yellow-500/30 text-yellow-700 rounded-xl text-sm font-medium hover:bg-yellow-500/20 transition-colors">
            <Clock className="w-4 h-4" />
            {pendingUsers} Pending Approvals
          </Link>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Link key={s.title} href={s.href}
            className="bg-card border border-border rounded-2xl p-5 hover:shadow-lg hover:border-blue-500/20 transition-all group">
            <div className="flex items-center justify-between mb-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorMap[s.color]}`}>
                <s.icon className="w-5 h-5" />
              </div>
              <TrendingUp className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-3xl font-black text-foreground">{s.value.toLocaleString()}</p>
            <p className="text-sm font-semibold text-foreground/70 mt-0.5">{s.title}</p>
            <p className="text-xs text-muted-foreground mt-1">{s.sub}</p>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-4 gap-4">
        {[
          { label: 'Approve Users', href: '/admin/users?status=PENDING', color: 'bg-blue-500', icon: CheckCircle },
          { label: 'Manage Events', href: '/admin/events/new', color: 'bg-emerald-500', icon: Calendar },
          { label: 'Post Job', href: '/admin/jobs/new', color: 'bg-orange-500', icon: Briefcase },
          { label: 'View Complaints', href: '/admin/complaints', color: 'bg-red-500', icon: AlertCircle },
        ].map((a) => (
          <Link key={a.label} href={a.href}
            className={`${a.color} text-white rounded-2xl p-5 hover:opacity-90 transition-all flex items-center gap-3`}>
            <a.icon className="w-6 h-6 opacity-80" />
            <span className="font-semibold">{a.label}</span>
          </Link>
        ))}
      </div>

      {/* Recent Registrations */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-bold text-lg">Recent Registrations</h2>
          <Link href="/admin/users" className="text-sm text-blue-500 hover:underline">View all →</Link>
        </div>
        <div className="divide-y divide-border">
          {recentActivity.map((u) => (
            <div key={u.id} className="flex items-center justify-between px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-sm font-bold">
                  {u.profile?.firstName?.[0] ?? u.email[0].toUpperCase()}
                </div>
                <div>
                  <p className="font-medium text-sm">
                    {u.profile ? `${u.profile.firstName} ${u.profile.lastName}` : u.email}
                  </p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  u.role === 'STUDENT' ? 'bg-blue-500/10 text-blue-600' : 'bg-emerald-500/10 text-emerald-600'
                }`}>
                  {u.role}
                </span>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1 ${
                  u.approvalStatus === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-600' :
                  u.approvalStatus === 'PENDING' ? 'bg-yellow-500/10 text-yellow-600' :
                  'bg-red-500/10 text-red-600'
                }`}>
                  {u.approvalStatus === 'APPROVED' ? <CheckCircle className="w-3 h-3" /> :
                   u.approvalStatus === 'PENDING' ? <Clock className="w-3 h-3" /> :
                   <XCircle className="w-3 h-3" />}
                  {u.approvalStatus}
                </span>
                {u.approvalStatus === 'PENDING' && (
                  <Link href={`/admin/users/${u.id}`}
                    className="text-xs px-3 py-1 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
                    Review
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Urgent Complaints Alert */}
      {urgentComplaints > 0 && (
        <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <AlertCircle className="w-6 h-6 text-red-500" />
            <h3 className="font-bold text-red-600">{urgentComplaints} Urgent Complaint{urgentComplaints > 1 ? 's' : ''} Need Attention</h3>
          </div>
          <p className="text-sm text-muted-foreground mb-4">These have been flagged as URGENT by our AI system and require immediate review.</p>
          <Link href="/admin/complaints?priority=URGENT"
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-xl text-sm font-medium hover:bg-red-600 transition-colors">
            View Urgent Complaints →
          </Link>
        </div>
      )}
    </div>
  )
}
