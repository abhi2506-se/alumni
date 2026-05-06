'use client'
// app/(auth)/login/page.tsx — Login with OTP verification

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { GraduationCap, Mail, Lock, Shield, Loader2, Eye, EyeOff, ArrowRight } from 'lucide-react'

type Step = 'credentials' | 'otp'

export default function LoginPage() {
  const router = useRouter()
  const params = useSearchParams()
  const [step, setStep] = useState<Step>('credentials')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [otpTimer, setOtpTimer] = useState(0)

  // ── Step 1: Verify credentials & send OTP ──────────────────────────────────
  const handleCredentials = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // First, send OTP
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to send OTP')
        return
      }

      setStep('otp')
      startOtpTimer()
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // ── Step 2: Verify OTP & sign in ───────────────────────────────────────────
  const handleOtpVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const result = await signIn('credentials', {
        email,
        password,
        otp,
        redirect: false,
      })

      if (result?.error) {
        setError(result.error.replace('Error: ', ''))
        return
      }

      // Redirect based on role (fetched from session)
      const sessionRes = await fetch('/api/auth/session')
      const session = await sessionRes.json()
      const role = session?.user?.role

      if (role === 'ADMIN') router.push('/admin/dashboard')
      else if (role === 'STUDENT') router.push('/student/dashboard')
      else if (role === 'ALUMNI') router.push('/alumni/dashboard')
      else router.push('/')
    } catch {
      setError('Verification failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const startOtpTimer = () => {
    setOtpTimer(60)
    const interval = setInterval(() => {
      setOtpTimer((t) => {
        if (t <= 1) { clearInterval(interval); return 0 }
        return t - 1
      })
    }, 1000)
  }

  const resendOtp = async () => {
    setLoading(true)
    try {
      await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      startOtpTimer()
      setError('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Alumni Portal</h1>
          <p className="text-slate-400 text-sm mt-1">
            {step === 'credentials' ? 'Sign in to your account' : 'Verify your identity'}
          </p>
        </div>

        {/* Card */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-sm">
          {/* Progress */}
          <div className="flex gap-2 mb-8">
            {(['credentials', 'otp'] as Step[]).map((s, i) => (
              <div key={s}
                className={`h-1.5 flex-1 rounded-full transition-all ${step === s || (i === 0 && step === 'otp') ? 'bg-blue-500' : 'bg-white/10'}`}
              />
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 mb-6 text-red-400 text-sm">
              {error}
            </div>
          )}

          {/* Step 1: Credentials */}
          {step === 'credentials' && (
            <form onSubmit={handleCredentials} className="space-y-5">
              <div>
                <label className="text-sm font-medium text-slate-300 mb-2 block">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@college.edu"
                    className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-300 mb-2 block">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-12 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                  />
                  <button type="button" onClick={() => setShowPwd(!showPwd)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading}
                className="w-full py-3 bg-blue-500 hover:bg-blue-400 disabled:opacity-50 rounded-xl font-semibold text-white transition-all flex items-center justify-center gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                {loading ? 'Sending OTP...' : 'Continue'}
              </button>
            </form>
          )}

          {/* Step 2: OTP */}
          {step === 'otp' && (
            <form onSubmit={handleOtpVerify} className="space-y-5">
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 text-sm text-blue-300 flex items-start gap-3">
                <Shield className="w-5 h-5 shrink-0 mt-0.5" />
                <p>A 6-digit OTP has been sent to <strong>{email}</strong>. It expires in 10 minutes.</p>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-300 mb-2 block">Enter OTP</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full px-4 py-4 bg-white/5 border border-white/10 rounded-xl text-white text-center text-3xl font-mono tracking-[0.5em] placeholder:text-slate-600 focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>

              <button type="submit" disabled={loading || otp.length !== 6}
                className="w-full py-3 bg-blue-500 hover:bg-blue-400 disabled:opacity-50 rounded-xl font-semibold text-white transition-all flex items-center justify-center gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                {loading ? 'Verifying...' : 'Verify & Login'}
              </button>

              <div className="text-center">
                {otpTimer > 0 ? (
                  <p className="text-sm text-slate-400">Resend OTP in <span className="text-blue-400 font-mono">{otpTimer}s</span></p>
                ) : (
                  <button type="button" onClick={resendOtp}
                    className="text-sm text-blue-400 hover:text-blue-300 transition-colors">
                    Resend OTP
                  </button>
                )}
              </div>

              <button type="button" onClick={() => { setStep('credentials'); setOtp(''); setError('') }}
                className="w-full py-2 text-sm text-slate-400 hover:text-white transition-colors">
                ← Back to credentials
              </button>
            </form>
          )}

          <p className="text-center text-sm text-slate-400 mt-6">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="text-blue-400 hover:text-blue-300 font-medium">
              Register here
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
