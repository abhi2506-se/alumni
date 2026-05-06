// app/api/auth/register/route.ts — User Registration

import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { sendApprovalEmail } from '@/lib/email'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['STUDENT', 'ALUMNI']),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  // Student fields (optional)
  enrollmentNo: z.string().optional(),
  department: z.string().optional(),
  semester: z.coerce.number().optional(),
  year: z.coerce.number().optional(),
  // Alumni fields (optional)
  graduationYear: z.coerce.number().optional(),
  degree: z.string().optional(),
  company: z.string().optional(),
  designation: z.string().optional(),
  industry: z.string().optional(),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const data = schema.parse(body)

    // Check email uniqueness
    const existing = await prisma.user.findUnique({ where: { email: data.email } })
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(data.password, 12)

    // Create user + profile in a transaction
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: data.email,
          password: hashedPassword,
          role: data.role,
          approvalStatus: 'PENDING', // Always starts pending
        },
      })

      // Create base profile
      await tx.profile.create({
        data: {
          userId: newUser.id,
          firstName: data.firstName,
          lastName: data.lastName,
        },
      })

      // Create role-specific profile
      if (data.role === 'STUDENT') {
        await tx.studentProfile.create({
          data: {
            userId: newUser.id,
            enrollmentNo: data.enrollmentNo,
            department: data.department,
            semester: data.semester,
            year: data.year,
            skills: [],
            interests: [],
            internships: [],
            achievements: [],
          },
        })
      } else {
        await tx.alumniProfile.create({
          data: {
            userId: newUser.id,
            graduationYear: data.graduationYear,
            degree: data.degree,
            company: data.company,
            designation: data.designation,
            industry: data.industry,
            skills: [],
            achievements: [],
          },
        })
      }

      // Create admin notification
      const admin = await tx.user.findFirst({ where: { role: 'ADMIN' } })
      if (admin) {
        await tx.notification.create({
          data: {
            userId: admin.id,
            type: 'APPROVAL',
            title: 'New Registration Pending',
            message: `${data.firstName} ${data.lastName} (${data.role}) has registered and awaits approval.`,
            data: { applicantId: newUser.id, role: data.role },
          },
        })
      }

      return newUser
    })

    return NextResponse.json({
      success: true,
      message: 'Account created successfully. Await admin approval.',
      userId: user.id,
    }, { status: 201 })

  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 })
    }
    console.error('[REGISTER ERROR]', err)
    return NextResponse.json({ error: 'Registration failed. Please try again.' }, { status: 500 })
  }
}
