// lib/auth.ts  — NextAuth v5 (beta) configuration
// Supports: Credentials (email+password) + OTP verification

import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { PrismaAdapter } from '@auth/prisma-adapter'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  otp: z.string().length(6).optional(),
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = (user as any).role
        token.approvalStatus = (user as any).approvalStatus
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string
        ;(session.user as any).role = token.role
        ;(session.user as any).approvalStatus = token.approvalStatus
      }
      return session
    },
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        otp: { label: 'OTP', type: 'text' },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials)
        if (!parsed.success) throw new Error('Invalid credentials format')

        const { email, password, otp } = parsed.data

        // 1. Find user
        const user = await prisma.user.findUnique({
          where: { email },
          include: { profile: true },
        })

        if (!user) throw new Error('No account found with this email')
        if (!user.isActive) throw new Error('Account has been deactivated')

        // 2. Verify password
        const isValid = await bcrypt.compare(password, user.password)
        if (!isValid) throw new Error('Incorrect password')

        // 3. Check approval status
        if (user.approvalStatus === 'PENDING') {
          throw new Error('Your account is pending admin approval')
        }
        if (user.approvalStatus === 'REJECTED') {
          throw new Error('Your account has been rejected. Contact admin.')
        }

        // 4. Verify OTP
        if (!otp) throw new Error('OTP_REQUIRED') // triggers OTP step on client

        const otpRecord = await prisma.otpSession.findUnique({ where: { email } })
        if (!otpRecord) throw new Error('OTP expired. Please request a new one.')
        if (new Date() > otpRecord.expiresAt) throw new Error('OTP has expired')
        if (otpRecord.otp !== otp) {
          await prisma.otpSession.update({
            where: { email },
            data: { attempts: { increment: 1 } },
          })
          throw new Error('Invalid OTP')
        }

        // 5. Cleanup OTP
        await prisma.otpSession.delete({ where: { email } })

        return {
          id: user.id,
          email: user.email,
          name: user.profile
            ? `${user.profile.firstName} ${user.profile.lastName}`
            : user.email,
          image: user.profile?.avatar ?? null,
          role: user.role,
          approvalStatus: user.approvalStatus,
        } as any
      },
    }),
  ],
})
