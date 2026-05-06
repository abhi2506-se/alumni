// lib/ai.ts  — OpenAI integration for chatbot & complaint classification

import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

// ─── Chatbot for students ─────────────────────────────────────────────────────
export async function chatbotResponse(
  userMessage: string,
  history: { role: 'user' | 'assistant'; content: string }[] = []
) {
  const systemPrompt = `You are an intelligent assistant for the College Alumni Portal. 
Your role is to help students with:
- Career guidance and advice
- Platform navigation and features
- Resume tips and interview preparation
- Connecting with alumni
- Job search strategies
- Academic to professional transition

Be friendly, concise, and actionable. Always encourage students to use the platform's features like the job board, mentorship, and alumni network.`

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: userMessage },
    ],
    max_tokens: 500,
    temperature: 0.7,
  })

  return response.choices[0].message.content ?? 'I could not process your request. Please try again.'
}

// ─── AI Complaint Classification ──────────────────────────────────────────────
export interface ComplaintAnalysis {
  category: 'TECHNICAL' | 'ACADEMIC' | 'HARASSMENT' | 'ADMINISTRATIVE' | 'OTHER'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  summary: string
  suggestedAction: string
  sensitivityWarning?: string
}

export async function classifyComplaint(
  subject: string,
  description: string
): Promise<ComplaintAnalysis> {
  const prompt = `Analyze this complaint and respond ONLY with a JSON object:

Subject: ${subject}
Description: ${description}

Respond with this exact JSON format (no markdown):
{
  "category": "TECHNICAL|ACADEMIC|HARASSMENT|ADMINISTRATIVE|OTHER",
  "priority": "LOW|MEDIUM|HIGH|URGENT",
  "summary": "one-sentence summary",
  "suggestedAction": "recommended action for admin",
  "sensitivityWarning": "warning if harassment/serious content, else null"
}

Rules:
- HARASSMENT/threats → URGENT
- Academic integrity → HIGH  
- Infrastructure issues → MEDIUM or HIGH
- General queries → LOW`

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 300,
    temperature: 0.3,
    response_format: { type: 'json_object' },
  })

  const content = response.choices[0].message.content ?? '{}'
  try {
    return JSON.parse(content) as ComplaintAnalysis
  } catch {
    return {
      category: 'OTHER',
      priority: 'MEDIUM',
      summary: subject,
      suggestedAction: 'Review manually',
    }
  }
}

// ─── Career guidance (detailed) ───────────────────────────────────────────────
export async function generateCareerGuidance(
  studentProfile: {
    skills: string[]
    interests: string[]
    department: string
    cgpa?: number
  }
) {
  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'user',
        content: `Generate personalized career guidance for this student:
Skills: ${studentProfile.skills.join(', ')}
Interests: ${studentProfile.interests.join(', ')}
Department: ${studentProfile.department}
CGPA: ${studentProfile.cgpa ?? 'Not specified'}

Provide:
1. Top 3 career paths
2. Key skills to develop
3. Recommended resources
4. Alumni network tips
Keep it under 300 words, formatted in simple paragraphs.`,
      },
    ],
    max_tokens: 400,
    temperature: 0.7,
  })

  return response.choices[0].message.content
}
