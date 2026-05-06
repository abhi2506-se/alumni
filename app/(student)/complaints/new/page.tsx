'use client'
// app/(student)/complaints/new/page.tsx — AI-assisted complaint form

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, Bot, Loader2, CheckCircle, Upload, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

interface AiAnalysis {
  category: string
  priority: string
  summary: string
  suggestedAction: string
  sensitivityWarning?: string
}

export default function NewComplaintPage() {
  const router = useRouter()
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [aiPreview, setAiPreview] = useState<AiAnalysis | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const priorityColor = (p: string) => ({
    LOW: 'text-emerald-600 bg-emerald-500/10',
    MEDIUM: 'text-yellow-600 bg-yellow-500/10',
    HIGH: 'text-orange-600 bg-orange-500/10',
    URGENT: 'text-red-600 bg-red-500/10',
  })[p] ?? 'text-muted-foreground bg-secondary'

  const analyzeWithAI = async () => {
    if (!subject.trim() || !description.trim()) return
    setAnalyzing(true)
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, description, preview: true }),
      })
      // For preview: call the classify endpoint directly
      const classifyRes = await fetch('/api/ai/classify-complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, description }),
      })
      if (classifyRes.ok) {
        const data = await classifyRes.json()
        setAiPreview(data.analysis)
      }
    } catch {}
    finally { setAnalyzing(false) }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim() || !description.trim()) {
      setError('Subject and description are required.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, description }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Failed to submit complaint'); return }
      setSubmitted(true)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally { setSubmitting(false) }
  }

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-10 h-10 text-emerald-500" />
        </div>
        <h2 className="text-2xl font-bold mb-3">Complaint Submitted</h2>
        <p className="text-muted-foreground mb-6">
          Your complaint has been submitted and classified by our AI system. The admin team will review and respond shortly.
        </p>
        <div className="flex gap-3 justify-center">
          <Link href="/student/complaints"
            className="px-6 py-2.5 bg-primary text-primary-foreground rounded-xl font-medium hover:opacity-90 transition-opacity">
            View My Complaints
          </Link>
          <Link href="/student/dashboard"
            className="px-6 py-2.5 bg-secondary border border-border rounded-xl font-medium hover:bg-accent transition-colors">
            Go to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link href="/student/complaints" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Complaints
        </Link>
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <AlertCircle className="w-6 h-6 text-orange-500" /> Raise a Complaint
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Our AI automatically categorizes and prioritizes your complaint for faster resolution.
        </p>
      </div>

      {/* AI badge */}
      <div className="flex items-center gap-3 p-4 bg-blue-500/5 border border-blue-500/20 rounded-2xl">
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center shrink-0">
          <Bot className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="font-semibold text-sm">AI-Powered Complaint System</p>
          <p className="text-xs text-muted-foreground">Fill in your complaint and click "Analyze with AI" to see category & priority before submitting.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-600 text-sm">{error}</div>
        )}

        {/* Subject */}
        <div>
          <label className="text-sm font-medium mb-1.5 block">Subject *</label>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} required
            placeholder="Brief description of your issue"
            className="w-full px-4 py-3 bg-secondary border border-border rounded-xl text-sm focus:outline-none focus:border-primary transition-colors" />
        </div>

        {/* Description */}
        <div>
          <label className="text-sm font-medium mb-1.5 block">Description *</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} required rows={6}
            placeholder="Describe your issue in detail. Include any relevant information, dates, or people involved..."
            className="w-full px-4 py-3 bg-secondary border border-border rounded-xl text-sm focus:outline-none focus:border-primary transition-colors resize-none" />
          <p className="text-xs text-muted-foreground mt-1">{description.length}/2000 characters</p>
        </div>

        {/* AI Analysis button */}
        {subject.trim() && description.length > 20 && (
          <button type="button" onClick={analyzeWithAI} disabled={analyzing}
            className="flex items-center gap-2 px-4 py-2 bg-purple-500/10 border border-purple-500/20 text-purple-600 rounded-xl text-sm font-medium hover:bg-purple-500/20 transition-colors">
            {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
            {analyzing ? 'Analyzing...' : 'Analyze with AI'}
          </button>
        )}

        {/* AI Preview */}
        {aiPreview && (
          <div className="p-4 bg-card border border-border rounded-2xl space-y-3">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <Bot className="w-4 h-4 text-purple-500" /> AI Analysis Preview
            </h3>
            {aiPreview.sensitivityWarning && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-600 text-xs">
                ⚠️ {aiPreview.sensitivityWarning}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Category</p>
                <span className="text-sm font-semibold px-2.5 py-1 bg-secondary rounded-lg">{aiPreview.category}</span>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Priority</p>
                <span className={`text-sm font-semibold px-2.5 py-1 rounded-lg ${priorityColor(aiPreview.priority)}`}>
                  {aiPreview.priority}
                </span>
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">AI Summary</p>
              <p className="text-sm text-foreground">{aiPreview.summary}</p>
            </div>
          </div>
        )}

        {/* Submit */}
        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={submitting}
            className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 transition-all flex items-center justify-center gap-2">
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitting ? 'Submitting...' : 'Submit Complaint'}
          </button>
          <Link href="/student/complaints"
            className="px-6 py-3 bg-secondary border border-border rounded-xl font-medium hover:bg-accent transition-colors">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}
