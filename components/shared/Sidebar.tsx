'use client'
// components/shared/Sidebar.tsx — Role-aware sidebar navigation

import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Users, Briefcase, MessageSquare, Calendar,
  AlertCircle, GraduationCap, Bell, BookOpen, Image, Settings,
  LogOut, ChevronRight, Bot, FileText, Megaphone,
} from 'lucide-react'
import { cn } from '@/lib/utils'

type NavItem = { label: string; href: string; icon: any; badge?: number }

const adminNav: NavItem[] = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Users', href: '/admin/users', icon: Users },
  { label: 'Jobs', href: '/admin/jobs', icon: Briefcase },
  { label: 'Events', href: '/admin/events', icon: Calendar },
  { label: 'Complaints', href: '/admin/complaints', icon: AlertCircle },
  { label: 'Courses', href: '/admin/courses', icon: BookOpen },
  { label: 'Gallery', href: '/admin/gallery', icon: Image },
  { label: 'Announcements', href: '/admin/announcements', icon: Megaphone },
  { label: 'Settings', href: '/admin/settings', icon: Settings },
]

const studentNav: NavItem[] = [
  { label: 'Dashboard', href: '/student/dashboard', icon: LayoutDashboard },
  { label: 'Alumni Network', href: '/student/connections', icon: Users },
  { label: 'Messages', href: '/student/chat', icon: MessageSquare },
  { label: 'Job Board', href: '/student/jobs', icon: Briefcase },
  { label: 'Events', href: '/student/events', icon: Calendar },
  { label: 'Courses', href: '/student/courses', icon: BookOpen },
  { label: 'Complaints', href: '/student/complaints', icon: AlertCircle },
  { label: 'AI Assistant', href: '/student/assistant', icon: Bot },
  { label: 'Notifications', href: '/student/notifications', icon: Bell },
  { label: 'My Profile', href: '/student/profile', icon: FileText },
]

const alumniNav: NavItem[] = [
  { label: 'Dashboard', href: '/alumni/dashboard', icon: LayoutDashboard },
  { label: 'Connections', href: '/alumni/connections', icon: Users },
  { label: 'Messages', href: '/alumni/chat', icon: MessageSquare },
  { label: 'Post a Job', href: '/alumni/jobs', icon: Briefcase },
  { label: 'Events', href: '/alumni/events', icon: Calendar },
  { label: 'My Posts', href: '/alumni/posts', icon: FileText },
  { label: 'Notifications', href: '/alumni/notifications', icon: Bell },
  { label: 'My Profile', href: '/alumni/profile', icon: FileText },
]

export function Sidebar() {
  const { data: session } = useSession()
  const pathname = usePathname()
  const user = session?.user as any

  const navItems =
    user?.role === 'ADMIN' ? adminNav :
    user?.role === 'STUDENT' ? studentNav :
    alumniNav

  const roleColors: Record<string, string> = {
    ADMIN: 'from-red-600 to-orange-500',
    STUDENT: 'from-blue-600 to-cyan-500',
    ALUMNI: 'from-emerald-600 to-teal-500',
  }

  return (
    <aside className="w-64 h-screen bg-card border-r border-border flex flex-col sticky top-0 overflow-y-auto">
      {/* Logo */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${roleColors[user?.role] ?? 'from-blue-600 to-cyan-500'} flex items-center justify-center`}>
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-sm text-foreground">Alumni Portal</p>
            <p className="text-xs text-muted-foreground capitalize">{user?.role?.toLowerCase()} Panel</p>
          </div>
        </div>
      </div>

      {/* User info */}
      <div className="px-4 py-3 mx-3 mt-3 rounded-xl bg-secondary">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${roleColors[user?.role] ?? 'from-blue-600 to-cyan-500'} flex items-center justify-center text-white text-xs font-bold`}>
            {user?.name?.[0]?.toUpperCase() ?? '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{user?.name ?? 'User'}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link key={item.href} href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group',
                active
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent'
              )}>
              <item.icon className={cn('w-4 h-4 shrink-0', active ? '' : 'group-hover:scale-110 transition-transform')} />
              <span className="flex-1">{item.label}</span>
              {item.badge && item.badge > 0 && (
                <span className="text-xs bg-red-500 text-white rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
              {active && <ChevronRight className="w-3 h-3 opacity-60" />}
            </Link>
          )
        })}
      </nav>

      {/* Sign out */}
      <div className="p-4 border-t border-border">
        <button onClick={() => signOut({ callbackUrl: '/login' })}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all">
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  )
}
