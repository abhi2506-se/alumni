// app/api/jobs/route.ts — Job board CRUD

import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const jobSchema = z.object({
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().optional(),
  type: z.enum(['full-time', 'part-time', 'internship', 'remote', 'contract']),
  description: z.string().min(10),
  requirements: z.array(z.string()).default([]),
  skills: z.array(z.string()).default([]),
  salary: z.string().optional(),
  deadline: z.string().optional().transform((d) => (d ? new Date(d) : undefined)),
})

// ── GET: List jobs with filters ───────────────────────────────────────────────
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') ?? '1')
    const limit = 15
    const skip = (page - 1) * limit
    const type = searchParams.get('type')
    const search = searchParams.get('q')
    const myJobs = searchParams.get('mine') === 'true'

    const session = await auth()
    const userId = (session?.user as any)?.id

    const where: any = { isActive: true }
    if (type) where.type = type
    if (myJobs && userId) where.posterId = userId
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        where,
        include: {
          poster: { include: { profile: true, alumniProfile: true } },
          _count: { select: { applications: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.job.count({ where }),
    ])

    // For authenticated students, add application status
    let jobsWithStatus = jobs
    if (userId) {
      const applications = await prisma.jobApplication.findMany({
        where: { applicantId: userId, jobId: { in: jobs.map((j) => j.id) } },
        select: { jobId: true, status: true },
      })
      const appMap = new Map(applications.map((a) => [a.jobId, a.status]))
      jobsWithStatus = jobs.map((j) => ({
        ...j,
        userApplicationStatus: appMap.get(j.id) ?? null,
      }))
    }

    return NextResponse.json({ jobs: jobsWithStatus, total, pages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('[JOBS GET]', err)
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 })
  }
}

// ── POST: Create a job (alumni/admin only) ────────────────────────────────────
export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const user = session.user as any
    if (!['ALUMNI', 'ADMIN'].includes(user.role)) {
      return NextResponse.json({ error: 'Only alumni and admins can post jobs' }, { status: 403 })
    }

    const body = await req.json()
    const data = jobSchema.parse(body)

    const job = await prisma.job.create({
      data: { ...data, posterId: user.id },
      include: { poster: { include: { profile: true } } },
    })

    // Notify all active students
    if (user.role === 'ADMIN' || true) {
      const students = await prisma.user.findMany({
        where: { role: 'STUDENT', approvalStatus: 'APPROVED', isActive: true },
        select: { id: true },
        take: 100, // Batch to avoid too many writes at once
      })

      await prisma.notification.createMany({
        data: students.map((s) => ({
          userId: s.id,
          type: 'JOB_POSTED' as const,
          title: 'New Job Posted',
          message: `${data.title} at ${data.company} — ${data.type}`,
          data: { jobId: job.id },
        })),
      })
    }

    return NextResponse.json({ success: true, job }, { status: 201 })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 })
    }
    console.error('[JOB POST]', err)
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 })
  }
}
