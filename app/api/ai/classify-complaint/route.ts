// app/api/ai/classify-complaint/route.ts

import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { classifyComplaint } from '@/lib/ai'

export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { subject, description } = await req.json()
    if (!subject || !description) {
      return NextResponse.json({ error: 'Subject and description required' }, { status: 400 })
    }

    const analysis = await classifyComplaint(subject, description)
    return NextResponse.json({ analysis })
  } catch (err) {
    console.error('[CLASSIFY COMPLAINT]', err)
    return NextResponse.json({ error: 'AI service unavailable' }, { status: 500 })
  }
}
