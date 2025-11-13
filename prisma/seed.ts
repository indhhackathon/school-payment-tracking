import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting seed...')

  // Create a demo school
  const school = await prisma.school.upsert({
    where: { id: 'demo-school-id' },
    update: {},
    create: {
      id: 'demo-school-id',
      name: 'École Marocaine Demo',
      address: '123 Rue Mohammed V, Casablanca',
      phone: '+212600000000',
      email: 'admin@ecole-demo.ma',
      currency: 'MAD',
      defaultTuition: 1500,
      invoiceDueDay: 5,
      reminderDaysBefore: 3,
      overdueReminderDays: 7,
      whatsappEnabled: false,
      invoiceTemplate: 'Bonjour {{parentName}},\n\nCeci est votre facture pour le mois de {{month}} pour {{studentName}}.\n\nMontant: {{amount}} MAD\nDate limite: {{dueDate}}\n\nMerci!',
      reminderTemplate: 'Bonjour {{parentName}},\n\nRappel: Le paiement pour {{studentName}} est dû le {{dueDate}}.\n\nMontant: {{amount}} MAD\n\nMerci de votre attention.',
      overdueTemplate: 'Bonjour {{parentName}},\n\nLe paiement pour {{studentName}} est en retard.\n\nMontant dû: {{amount}} MAD\nDate limite dépassée: {{dueDate}}\n\nMerci de régulariser votre situation.',
      confirmationTemplate: 'Bonjour {{parentName}},\n\nNous confirmons la réception de votre paiement de {{amount}} MAD pour {{studentName}}.\n\nMerci!',
      onboardingComplete: true,
    },
  })

  console.log('School created:', school.name)

  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 10)
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@payschool.ma' },
    update: {},
    create: {
      email: 'admin@payschool.ma',
      password: hashedPassword,
      name: 'Administrator',
      role: 'ADMIN',
      schoolId: school.id,
    },
  })

  console.log('Admin user created:', adminUser.email)

  // Create staff user
  const staffPassword = await bcrypt.hash('staff123', 10)
  const staffUser = await prisma.user.upsert({
    where: { email: 'staff@payschool.ma' },
    update: {},
    create: {
      email: 'staff@payschool.ma',
      password: staffPassword,
      name: 'Staff Member',
      role: 'STAFF',
      schoolId: school.id,
    },
  })

  console.log('Staff user created:', staffUser.email)

  // Create demo students
  const students = [
    {
      firstName: 'Ahmed',
      lastName: 'Alami',
      dateOfBirth: new Date('2010-05-15'),
      grade: '6ème',
      studentId: 'STU001',
      parentName: 'Mohammed Alami',
      parentPhone: '+212600111111',
      parentEmail: 'alami@email.com',
      monthlyTuition: 1500,
    },
    {
      firstName: 'Fatima',
      lastName: 'Benjelloun',
      dateOfBirth: new Date('2011-08-22'),
      grade: '5ème',
      studentId: 'STU002',
      parentName: 'Aicha Benjelloun',
      parentPhone: '+212600222222',
      parentEmail: 'benjelloun@email.com',
      monthlyTuition: 1500,
    },
    {
      firstName: 'Youssef',
      lastName: 'El Amrani',
      dateOfBirth: new Date('2012-03-10'),
      grade: '4ème',
      studentId: 'STU003',
      parentName: 'Hassan El Amrani',
      parentPhone: '+212600333333',
      parentEmail: 'elamrani@email.com',
      monthlyTuition: 1500,
    },
  ]

  for (const studentData of students) {
    const student = await prisma.student.create({
      data: {
        ...studentData,
        schoolId: school.id,
      },
    })
    console.log('Student created:', student.firstName, student.lastName)

    // Create a sample invoice for each student
    const invoiceNumber = `INV-2024-01-${student.studentId}`
    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        schoolId: school.id,
        studentId: student.id,
        amount: student.monthlyTuition,
        dueDate: new Date('2024-01-05'),
        monthYear: '2024-01',
        description: 'Frais de scolarité - Janvier 2024',
        status: 'PENDING',
      },
    })
    console.log('Invoice created:', invoiceNumber)
  }

  console.log('Seed completed successfully!')
}

main()
  .catch((e) => {
    console.error('Error during seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
