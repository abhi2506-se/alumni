// lib/email.ts  — Nodemailer-based email utility

import nodemailer from 'nodemailer'
import { prisma } from '@/lib/prisma'

// ─── Transporter ─────────────────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

// ─── Generate & Store OTP ─────────────────────────────────────────────────────
export async function generateAndSendOtp(email: string, purpose: string = 'login') {
  const otp = Math.floor(100000 + Math.random() * 900000).toString()
  const expiresAt = new Date(Date.now() + (Number(process.env.OTP_EXPIRY_MINUTES) || 10) * 60_000)

  await prisma.otpSession.upsert({
    where: { email },
    create: { email, otp, expiresAt },
    update: { otp, expiresAt, attempts: 0 },
  })

  await sendEmail({
    to: email,
    subject: `Your Alumni Portal OTP — ${otp}`,
    html: otpEmailTemplate(otp, purpose),
  })

  return otp
}

// ─── Send Email ───────────────────────────────────────────────────────────────
export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string
  subject: string
  html?: string
  text?: string
}) {
  return transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
    text,
  })
}

// ─── Account Change Notification ─────────────────────────────────────────────
export async function sendAccountChangeEmail(email: string, changes: string) {
  return sendEmail({
    to: email,
    subject: 'Alumni Portal — Account Updated',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f9fafb;padding:24px;border-radius:12px;">
        <h2 style="color:#1e40af;">Account Update Notice</h2>
        <p>Hi there,</p>
        <p>Your Alumni Portal account was recently updated:</p>
        <div style="background:#fff;border-left:4px solid #1e40af;padding:16px;border-radius:8px;margin:16px 0;">
          <p style="margin:0;color:#374151;">${changes}</p>
        </div>
        <p>If you did not make this change, please contact our support team immediately.</p>
        <p style="color:#6b7280;font-size:14px;">— Alumni Portal Team</p>
      </div>
    `,
  })
}

// ─── Approval Email ───────────────────────────────────────────────────────────
export async function sendApprovalEmail(email: string, approved: boolean, reason?: string) {
  const subject = approved ? 'Account Approved 🎉' : 'Account Registration Update'
  return sendEmail({
    to: email,
    subject: `Alumni Portal — ${subject}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f9fafb;padding:24px;border-radius:12px;">
        <h2 style="color:${approved ? '#166534' : '#991b1b'};">${approved ? '✅ Account Approved!' : '❌ Registration Status Update'}</h2>
        <p>${
          approved
            ? 'Congratulations! Your Alumni Portal account has been approved. You can now log in and access all features.'
            : `Your account registration has been reviewed. ${reason ? `Reason: ${reason}` : 'Please contact admin for more information.'}`
        }</p>
        ${approved ? `<a href="${process.env.NEXT_PUBLIC_APP_URL}/login" style="display:inline-block;background:#1e40af;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;margin-top:16px;">Log In Now</a>` : ''}
        <p style="color:#6b7280;font-size:14px;margin-top:24px;">— Alumni Portal Team</p>
      </div>
    `,
  })
}

// ─── OTP Email Template ───────────────────────────────────────────────────────
function otpEmailTemplate(otp: string, purpose: string) {
  return `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f9fafb;padding:24px;border-radius:12px;">
      <div style="text-align:center;margin-bottom:24px;">
        <h1 style="color:#1e40af;margin:0;">🎓 Alumni Portal</h1>
      </div>
      <div style="background:#fff;padding:24px;border-radius:12px;border:1px solid #e5e7eb;">
        <h2 style="color:#111827;margin-top:0;">Your Verification Code</h2>
        <p style="color:#4b5563;">Use this OTP to ${purpose === 'login' ? 'complete your login' : 'verify your account'}:</p>
        <div style="background:#eff6ff;border:2px dashed #3b82f6;border-radius:12px;padding:24px;text-align:center;margin:24px 0;">
          <span style="font-size:40px;font-weight:900;letter-spacing:12px;color:#1e40af;">${otp}</span>
        </div>
        <p style="color:#6b7280;font-size:14px;">This OTP expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
        <p style="color:#6b7280;font-size:14px;">If you did not request this, please ignore this email.</p>
      </div>
    </div>
  `
}
