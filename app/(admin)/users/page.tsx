'use client'
// app/(admin)/users/page.tsx — Admin user management with approve/reject

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { CheckCircle, XCircle, Clock, Search, Filter, Star, UserX, UserCheck, Eye } from 'lucide-react'
import Link from 'next/link'

interface User {
  id: string
  email: string
  role: string
  approvalStatus: string
  isActive: boolean
  createdAt: string
  profile?: { firstName: string; lastName: string; avatar?: string }
  studentProfile?: { department?: string; enrollmentNo?: string }
  alumniProfile?: { company?: string; designation?: string; isVerified: boolean }
  _count: { sentConnections: number; posts: number; complaints: number }
}

export default function AdminUsersPage() {
  const router = useRouter()
  const params = useSearchParams()
  const [users, setUsers] = useState<User[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState(params.get('role') ?? '')
  const [statusFilter, setStatusFilter] = useState(params.get('status') ?? '')
  const [page, setPage] = useState(1)

  const loadUsers = async () => {
    setLoading(true)
    try {
      const qp = new URLSearchParams({
        page: page.toString(),
        ...(search ? { q: search } : {}),
        ...(roleFilter ? { role: roleFilter } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      })
      const res = await fetch(`/api/admin/users?${qp}`)
      const data = await res.json()
      setUsers(data.users ?? [])
      setTotal(data.total ?? 0)
    } finally { setLoading(false) }
  }

  useEffect(() => { loadUsers() }, [page, roleFilter, statusFilter])
  useEffect(() => {
    const t = setTimeout(() => loadUsers(), 400)
    return () => clearTimeout(t)
  }, [search])

  const handleAction = async (userId: string, action: string, reason?: string) => {
    setActionLoading(userId + action)
    try {
      await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action, reason }),
      })
      await loadUsers()
    } finally { setActionLoading(null) }
  }

  const statusBadge = (status: string) => {
    const map: Record<string, { color: string; icon: any }> = {
      APPROVED: { color: 'bg-emerald-500/10 text-emerald-600', icon: CheckCircle },
      PENDING: { color: 'bg-yellow-500/10 text-yellow-600', icon: Clock },
      REJECTED: { color: 'bg-red-500/10 text-red-600', icon: XCircle },
    }
    const { color, icon: Icon } = map[status] ?? { color: 'bg-muted text-muted-foreground', icon: Clock }
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${color}`}>
        <Icon className="w-3 h-3" />{status}
      </span>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">User Management</h1>
          <p className="text-muted-foreground text-sm mt-1">{total} total users</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-2xl p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-secondary border border-border rounded-xl focus:outline-none focus:border-primary" />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-secondary border border-border rounded-xl focus:outline-none">
          <option value="">All Roles</option>
          <option value="STUDENT">Students</option>
          <option value="ALUMNI">Alumni</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-secondary border border-border rounded-xl focus:outline-none">
          <option value="">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {/* Users table */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Loading...</div>
        ) : users.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">No users found</div>
        ) : (
          <div className="divide-y divide-border">
            {users.map((u) => (
              <div key={u.id} className="px-6 py-4 flex items-center gap-4">
                {/* Avatar */}
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0 ${
                  u.role === 'STUDENT' ? 'bg-gradient-to-br from-blue-500 to-cyan-500' : 'bg-gradient-to-br from-emerald-500 to-teal-500'
                }`}>
                  {u.profile?.firstName?.[0] ?? u.email[0].toUpperCase()}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-sm">
                      {u.profile ? `${u.profile.firstName} ${u.profile.lastName}` : 'No name'}
                    </p>
                    {u.alumniProfile?.isVerified && (
                      <span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 bg-emerald-500/10 text-emerald-600 rounded-full font-semibold">
                        <Star className="w-2.5 h-2.5" /> Verified
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {u.role === 'STUDENT'
                      ? `${u.studentProfile?.department ?? 'No dept'} · ${u.studentProfile?.enrollmentNo ?? 'No enrollment'}`
                      : `${u.alumniProfile?.designation ?? ''} ${u.alumniProfile?.company ? `at ${u.alumniProfile.company}` : ''}`}
                  </p>
                </div>

                {/* Badges */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                    u.role === 'STUDENT' ? 'bg-blue-500/10 text-blue-600' : 'bg-emerald-500/10 text-emerald-600'
                  }`}>
                    {u.role}
                  </span>
                  {statusBadge(u.approvalStatus)}
                  {!u.isActive && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-500/10 text-gray-500 font-semibold">INACTIVE</span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <Link href={`/admin/users/${u.id}`} className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground">
                    <Eye className="w-4 h-4" />
                  </Link>
                  {u.approvalStatus === 'PENDING' && (
                    <>
                      <button onClick={() => handleAction(u.id, 'approve')}
                        disabled={!!actionLoading}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 disabled:opacity-50 font-medium">
                        <CheckCircle className="w-3 h-3" /> Approve
                      </button>
                      <button onClick={() => handleAction(u.id, 'reject', 'Does not meet eligibility criteria.')}
                        disabled={!!actionLoading}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs bg-red-500 text-white rounded-xl hover:bg-red-600 disabled:opacity-50 font-medium">
                        <XCircle className="w-3 h-3" /> Reject
                      </button>
                    </>
                  )}
                  {u.approvalStatus === 'APPROVED' && u.role === 'ALUMNI' && !u.alumniProfile?.isVerified && (
                    <button onClick={() => handleAction(u.id, 'verify-alumni')}
                      disabled={!!actionLoading}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs bg-yellow-500 text-white rounded-xl hover:bg-yellow-600 disabled:opacity-50 font-medium">
                      <Star className="w-3 h-3" /> Verify
                    </button>
                  )}
                  {u.isActive ? (
                    <button onClick={() => handleAction(u.id, 'deactivate')}
                      disabled={!!actionLoading}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors">
                      <UserX className="w-4 h-4" />
                    </button>
                  ) : (
                    <button onClick={() => handleAction(u.id, 'activate')}
                      disabled={!!actionLoading}
                      className="p-1.5 rounded-lg hover:bg-emerald-500/10 text-muted-foreground hover:text-emerald-500 transition-colors">
                      <UserCheck className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {total > 20 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: Math.ceil(total / 20) }, (_, i) => i + 1).slice(0, 10).map((p) => (
            <button key={p} onClick={() => setPage(p)}
              className={`w-9 h-9 rounded-xl text-sm font-medium transition-colors ${
                page === p ? 'bg-primary text-primary-foreground' : 'bg-card border border-border hover:bg-accent'
              }`}>
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
