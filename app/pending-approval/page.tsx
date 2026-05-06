// app/pending-approval/page.tsx

import { auth } from '@/lib/auth'
import { signOut } from '@/lib/auth'
import { Clock, GraduationCap, Mail } from 'lucide-react'

export default async function PendingApprovalPage() {
  const session = await auth()
  const user = session?.user as any

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md text-center">
        <div className="w-20 h-20 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <Clock className="w-10 h-10 text-yellow-400" />
        </div>
        <div className="flex items-center justify-center gap-2 mb-6">
          <GraduationCap className="w-5 h-5 text-blue-400" />
          <span className="text-white font-bold">Alumni Portal</span>
        </div>
        <h1 className="text-2xl font-bold text-white mb-3">Account Pending Approval</h1>
        <p className="text-slate-400 mb-4">
          Your account is currently under review by our admin team. This usually takes <strong className="text-white">1-2 business days</strong>.
        </p>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-6 flex items-center gap-3 text-left">
          <Mail className="w-5 h-5 text-blue-400 shrink-0" />
          <div>
            <p className="text-sm text-white font-medium">Email notification</p>
            <p className="text-xs text-slate-400">You&apos;ll receive an email at <strong className="text-slate-300">{user?.email}</strong> once your account is approved or rejected.</p>
          </div>
        </div>
        <form action={async () => {
          'use server'
          await signOut({ redirectTo: '/login' })
        }}>
          <button type="submit"
            className="px-6 py-2.5 bg-white/10 border border-white/20 text-white rounded-xl font-medium hover:bg-white/20 transition-colors text-sm">
            Sign Out
          </button>
        </form>
      </div>
    </div>
  )
}
