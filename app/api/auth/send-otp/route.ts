// app/api/auth/send-otp/route.ts — Validate credentials & send OTP

import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { generateAndSendOtp } from '@/lib/email'

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json()

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    // Find user
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      return NextResponse.json({ error: 'No account found with this email' }, { status: 404 })
    }

    if (!user.isActive) {
      return NextResponse.json({ error: 'Account has been deactivated' }, { status: 403 })
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password)
    if (!isValid) {
      return NextResponse.json({ error: 'Incorrect password' }, { status: 401 })
    }

    // Check approval
    if (user.approvalStatus === 'PENDING') {
      return NextResponse.json({ error: 'Your account is pending admin approval' }, { status: 403 })
    }
    if (user.approvalStatus === 'REJECTED') {
      return NextResponse.json({ error: 'Your account has been rejected. Contact admin.' }, { status: 403 })
    }

    // Rate limiting: prevent OTP spam (max 1 per minute)
    const existing = await prisma.otpSession.findUnique({ where: { email } })
    if (existing && new Date().getTime() - existing.createdAt.getTime() < 60_000) {
      return NextResponse.json({ error: 'Please wait 1 minute before requesting another OTP' }, { status: 429 })
    }

    // Generate & send OTP
    await generateAndSendOtp(email, 'login')

    return NextResponse.json({ success: true, message: 'OTP sent to your email' })

  } catch (err) {
    console.error('[SEND_OTP ERROR]', err)
    return NextResponse.json({ error: 'Failed to send OTP. Please try again.' }, { status: 500 })
  }
}
