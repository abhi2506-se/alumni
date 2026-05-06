'use client'
// app/(auth)/register/page.tsx — Registration with role selection

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { GraduationCap, User, Mail, Lock, Loader2, Eye, EyeOff, BookOpen, Briefcase, CheckCircle } from 'lucide-react'

type Role = 'STUDENT' | 'ALUMNI'

export default function RegisterPage() {
  const router = useRouter()
  const params = useSearchParams()
  const [role, setRole] = useState<Role>((params.get('role')?.toUpperCase() as Role) || 'STUDENT')
  const [step, setStep] = useState<1 | 2>(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [showPwd, setShowPwd] = useState(false)

  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', password: '', confirmPassword: '',
    // Student fields
    enrollmentNo: '', department: '', semester: '', year: '',
    // Alumni fields
    graduationYear: '', degree: '', company: '', designation: '', industry: '',
  })

  const update = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match')
      return
    }
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, role }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Registration failed'); return }
      setSuccess(true)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-emerald-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">Registration Successful!</h2>
          <p className="text-slate-400 mb-6">
            Your account is <strong className="text-yellow-400">pending admin approval</strong>.
            You&apos;ll receive an email once it&apos;s reviewed.
          </p>
          <Link href="/login"
            className="inline-block px-8 py-3 bg-blue-500 hover:bg-blue-400 rounded-xl font-semibold text-white transition-all">
            Go to Login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Create Account</h1>
          <p className="text-slate-400 text-sm mt-1">Join the Alumni Portal network</p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-sm">
          {/* Role Selector */}
          <div className="grid grid-cols-2 gap-3 mb-8">
            {(['STUDENT', 'ALUMNI'] as Role[]).map((r) => (
              <button key={r} type="button" onClick={() => setRole(r)}
                className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                  role === r
                    ? 'border-blue-500 bg-blue-500/10 text-white'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:border-white/30'
                }`}>
                {r === 'STUDENT' ? <BookOpen className="w-5 h-5" /> : <Briefcase className="w-5 h-5" />}
                <span className="font-semibold">{r === 'STUDENT' ? 'Student' : 'Alumni'}</span>
              </button>
            ))}
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 mb-6 text-red-400 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name */}
            <div className="grid grid-cols-2 gap-4">
              <Field label="First Name" icon={<User className="w-4 h-4" />}>
                <input required placeholder="John" value={form.firstName}
                  onChange={(e) => update('firstName', e.target.value)}
                  className="input-base" />
              </Field>
              <Field label="Last Name" icon={<User className="w-4 h-4" />}>
                <input required placeholder="Doe" value={form.lastName}
                  onChange={(e) => update('lastName', e.target.value)}
                  className="input-base" />
              </Field>
            </div>

            {/* Email */}
            <Field label="Email Address" icon={<Mail className="w-4 h-4" />}>
              <input type="email" required placeholder="you@college.edu" value={form.email}
                onChange={(e) => update('email', e.target.value)} className="input-base" />
            </Field>

            {/* Password */}
            <div className="grid grid-cols-2 gap-4">
              <Field label="Password" icon={<Lock className="w-4 h-4" />}>
                <div className="relative">
                  <input type={showPwd ? 'text' : 'password'} required placeholder="••••••••"
                    minLength={8} value={form.password}
                    onChange={(e) => update('password', e.target.value)}
                    className="input-base pr-10 w-full" />
                  <button type="button" onClick={() => setShowPwd(!showPwd)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </Field>
              <Field label="Confirm Password" icon={<Lock className="w-4 h-4" />}>
                <input type="password" required placeholder="••••••••" value={form.confirmPassword}
                  onChange={(e) => update('confirmPassword', e.target.value)} className="input-base" />
              </Field>
            </div>

            {/* Role-specific fields */}
            {role === 'STUDENT' ? (
              <div className="grid grid-cols-2 gap-4">
                <Field label="Enrollment No">
                  <input placeholder="CS/2021/001" value={form.enrollmentNo}
                    onChange={(e) => update('enrollmentNo', e.target.value)} className="input-base" />
                </Field>
                <Field label="Department">
                  <input placeholder="Computer Science" value={form.department}
                    onChange={(e) => update('department', e.target.value)} className="input-base" />
                </Field>
                <Field label="Current Semester">
                  <input type="number" min={1} max={8} placeholder="6" value={form.semester}
                    onChange={(e) => update('semester', e.target.value)} className="input-base" />
                </Field>
                <Field label="Year">
                  <input type="number" min={1} max={4} placeholder="3" value={form.year}
                    onChange={(e) => update('year', e.target.value)} className="input-base" />
                </Field>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <Field label="Graduation Year">
                  <input type="number" placeholder="2022" value={form.graduationYear}
                    onChange={(e) => update('graduationYear', e.target.value)} className="input-base" />
                </Field>
                <Field label="Degree">
                  <input placeholder="B.Tech CSE" value={form.degree}
                    onChange={(e) => update('degree', e.target.value)} className="input-base" />
                </Field>
                <Field label="Current Company">
                  <input placeholder="Google" value={form.company}
                    onChange={(e) => update('company', e.target.value)} className="input-base" />
                </Field>
                <Field label="Designation">
                  <input placeholder="Software Engineer" value={form.designation}
                    onChange={(e) => update('designation', e.target.value)} className="input-base" />
                </Field>
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full py-3 bg-blue-500 hover:bg-blue-400 disabled:opacity-50 rounded-xl font-semibold text-white transition-all flex items-center justify-center gap-2 mt-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-slate-400 mt-6">
            Already have an account?{' '}
            <Link href="/login" className="text-blue-400 hover:text-blue-300 font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

function Field({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium text-slate-400 mb-1.5 block">{label}</label>
      <div className="relative">{children}</div>
    </div>
  )
}
