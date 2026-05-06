// app/api/ai/chatbot/route.ts — AI Chatbot for student guidance

import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { chatbotResponse } from '@/lib/ai'

export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { message, history = [] } = await req.json()
    if (!message?.trim()) return NextResponse.json({ error: 'Message is required' }, { status: 400 })

    const reply = await chatbotResponse(message, history)
    return NextResponse.json({ reply })
  } catch (err) {
    console.error('[AI CHATBOT]', err)
    return NextResponse.json({ error: 'AI service unavailable' }, { status: 500 })
  }
}
