// app/page.tsx  — Public landing page

import Link from 'next/link'
import { GraduationCap, Users, Briefcase, MessageSquare, Calendar, ShieldCheck, ArrowRight, Star } from 'lucide-react'

export default function LandingPage() {
  const features = [
    { icon: Users, title: 'Alumni Network', desc: 'Connect students with verified alumni for mentorship and guidance.', color: 'bg-blue-500' },
    { icon: Briefcase, title: 'Job Board', desc: 'Alumni post exclusive opportunities; students apply directly.', color: 'bg-emerald-500' },
    { icon: MessageSquare, title: 'Real-time Chat', desc: 'Secure 1-on-1 messaging once connected — no spam.', color: 'bg-purple-500' },
    { icon: Calendar, title: 'Events', desc: 'Workshops, webinars, reunions — all in one place.', color: 'bg-orange-500' },
    { icon: ShieldCheck, title: 'AI-Powered', desc: 'Career chatbot & smart complaint classification with OpenAI.', color: 'bg-pink-500' },
    { icon: GraduationCap, title: 'Courses', desc: 'Admin-curated learning paths to upskill students.', color: 'bg-indigo-500' },
  ]

  const stats = [
    { label: 'Alumni Registered', value: '2,500+' },
    { label: 'Jobs Posted', value: '850+' },
    { label: 'Connections Made', value: '5,200+' },
    { label: 'Events Hosted', value: '120+' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white">
      {/* ── Nav ── */}
      <nav className="border-b border-white/10 backdrop-blur-sm bg-white/5 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-500 rounded-xl flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold">Alumni Portal</span>
          </div>
          <div className="flex gap-3">
            <Link href="/login"
              className="px-4 py-2 rounded-xl text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 transition-all">
              Login
            </Link>
            <Link href="/register"
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-blue-500 hover:bg-blue-400 transition-all">
              Register
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="max-w-7xl mx-auto px-6 py-24 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/20 border border-blue-500/30 rounded-full text-sm text-blue-300 mb-8">
          <Star className="w-4 h-4" />
          Production-Ready Alumni Portal System
        </div>
        <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">
          Bridge the Gap Between
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400">
            Students & Alumni
          </span>
        </h1>
        <p className="text-xl text-slate-300 max-w-2xl mx-auto mb-10">
          A unified platform for college networks — connect, mentor, hire, and grow together.
          Powered by AI. Built for the future.
        </p>
        <div className="flex flex-wrap gap-4 justify-center">
          <Link href="/register?role=student"
            className="px-8 py-4 bg-blue-500 hover:bg-blue-400 rounded-2xl font-semibold text-lg transition-all flex items-center gap-2 group">
            Join as Student <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link href="/register?role=alumni"
            className="px-8 py-4 bg-white/10 hover:bg-white/20 border border-white/20 rounded-2xl font-semibold text-lg transition-all">
            Join as Alumni
          </Link>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="max-w-5xl mx-auto px-6 mb-20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((s) => (
            <div key={s.label} className="bg-white/5 border border-white/10 rounded-2xl p-6 text-center">
              <p className="text-3xl font-black text-blue-400">{s.value}</p>
              <p className="text-sm text-slate-400 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section className="max-w-7xl mx-auto px-6 pb-24">
        <h2 className="text-3xl font-bold text-center mb-12">Everything Your Network Needs</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <div key={f.title}
              className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 hover:border-white/20 transition-all group">
              <div className={`w-12 h-12 ${f.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                <f.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-bold mb-2">{f.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Role Cards ── */}
      <section className="max-w-5xl mx-auto px-6 pb-24">
        <h2 className="text-3xl font-bold text-center mb-12">Who is it for?</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { role: 'Admin', color: 'from-red-600 to-orange-500', icon: '🎓', desc: 'Manage users, events, jobs, complaints, and the entire ecosystem.' },
            { role: 'Students', color: 'from-blue-600 to-cyan-500', icon: '📚', desc: 'Connect with alumni, find jobs, attend events, and get AI-powered guidance.' },
            { role: 'Alumni', color: 'from-emerald-600 to-teal-500', icon: '💼', desc: 'Mentor students, post jobs, share updates, and give back to your alma mater.' },
          ].map((r) => (
            <div key={r.role}
              className={`bg-gradient-to-br ${r.color} rounded-2xl p-6 text-white`}>
              <div className="text-4xl mb-4">{r.icon}</div>
              <h3 className="text-xl font-bold mb-2">{r.role}</h3>
              <p className="text-white/80 text-sm leading-relaxed">{r.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-white/10 py-8 text-center text-slate-400 text-sm">
        <div className="flex items-center justify-center gap-2 mb-2">
          <GraduationCap className="w-4 h-4" />
          <span className="font-semibold text-white">Alumni Portal</span>
        </div>
        <p>Built with Next.js · Prisma · PostgreSQL · OpenAI · Pusher</p>
      </footer>
    </div>
  )
}
