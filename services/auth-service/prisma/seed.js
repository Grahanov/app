import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding auth database...')

  const passwordHash = await bcrypt.hash('password123', 10)

  const users = [
    {
      email: 'admin@rems.id',
      fullName: 'Super Admin REMS',
      phone: '081234567890',
      role: 'SUPER_ADMIN',
      isActive: true,
    },
    {
      email: 'organizer@rems.id',
      fullName: 'Event Organizer Lead',
      phone: '081234567891',
      role: 'EVENT_ORGANIZER',
      isActive: true,
    },
    {
      email: 'volunteer@rems.id',
      fullName: 'Volunteer Official',
      phone: '081234567892',
      role: 'VOLUNTEER',
      isActive: true,
    },
    {
      email: 'runner@rems.id',
      fullName: 'Budi Santoso',
      phone: '081234567893',
      role: 'PARTICIPANT',
      isActive: true,
    },
    {
      email: 'dewi@rems.id',
      fullName: 'Dewi Anggraini',
      phone: '081234567894',
      role: 'PARTICIPANT',
      isActive: true,
    }
  ]

  for (const u of users) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        fullName: u.fullName,
        phone: u.phone,
        role: u.role,
        isActive: u.isActive,
        password: passwordHash,
      },
      create: {
        email: u.email,
        fullName: u.fullName,
        phone: u.phone,
        role: u.role,
        isActive: u.isActive,
        password: passwordHash,
      }
    })
    console.log(`User created/updated: ${user.fullName} (${user.email}) - Role: ${user.role}`)
  }

  console.log('Auth seeding completed successfully.')
}

main()
  .catch((e) => {
    console.error('Error seeding auth:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
