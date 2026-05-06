// prisma/seed.ts — Database seed: creates initial admin user

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@college.edu'
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'Admin@123456'

  // Check if admin already exists
  const existing = await prisma.user.findUnique({ where: { email: adminEmail } })
  if (existing) {
    console.log('✅ Admin already exists, skipping.')
    return
  }

  const hashed = await bcrypt.hash(adminPassword, 12)

  const admin = await prisma.user.create({
    data: {
      email: adminEmail,
      password: hashed,
      role: 'ADMIN',
      approvalStatus: 'APPROVED',
      isEmailVerified: true,
      isActive: true,
      profile: {
        create: {
          firstName: 'Super',
          lastName: 'Admin',
        },
      },
    },
  })

  console.log(`✅ Admin created: ${admin.email}`)
  console.log(`   Password: ${adminPassword}`)
  console.log('')
  console.log('🎓 Alumni Portal seeded successfully!')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
