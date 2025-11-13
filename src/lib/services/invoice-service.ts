import { prisma } from '@/lib/prisma'
import { generateInvoiceNumber, getMonthYearString, isOverdue } from '@/lib/utils'

export async function createMonthlyInvoices(schoolId: string, year: number, month: number) {
  const school = await prisma.school.findUnique({
    where: { id: schoolId }
  })

  if (!school) {
    throw new Error('School not found')
  }

  const activeStudents = await prisma.student.findMany({
    where: { schoolId, active: true }
  })

  const monthYear = `${year}-${month.toString().padStart(2, '0')}`
  const dueDate = new Date(year, month - 1, school.invoiceDueDay)

  // Check if invoices already exist for this month
  const existingInvoices = await prisma.invoice.findMany({
    where: {
      schoolId,
      monthYear
    }
  })

  if (existingInvoices.length > 0) {
    throw new Error(`Invoices for ${monthYear} already exist`)
  }

  const invoices = []
  let sequence = 1

  for (const student of activeStudents) {
    const invoiceNumber = generateInvoiceNumber(schoolId, year, month, sequence)

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        schoolId,
        studentId: student.id,
        amount: student.monthlyTuition,
        dueDate,
        monthYear,
        description: `Frais de scolarité - ${new Date(year, month - 1).toLocaleDateString('fr-MA', { month: 'long', year: 'numeric' })}`,
        status: 'PENDING'
      }
    })

    invoices.push(invoice)
    sequence++
  }

  return invoices
}

export async function updateInvoiceStatus(invoiceId: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { payments: true }
  })

  if (!invoice) {
    throw new Error('Invoice not found')
  }

  const totalPaid = invoice.payments.reduce((sum, payment) => sum + payment.amount, 0)

  let status = invoice.status
  if (totalPaid >= invoice.amount) {
    status = 'PAID'
  } else if (isOverdue(invoice.dueDate) && status !== 'PAID') {
    status = 'OVERDUE'
  } else if (status !== 'PAID') {
    status = 'PENDING'
  }

  await prisma.invoice.update({
    where: { id: invoiceId },
    data: {
      paidAmount: totalPaid,
      status,
      paidAt: status === 'PAID' ? new Date() : null
    }
  })

  // Update student balance
  await updateStudentBalance(invoice.studentId)

  return { status, totalPaid }
}

export async function updateStudentBalance(studentId: string) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      invoices: true,
      payments: true
    }
  })

  if (!student) {
    throw new Error('Student not found')
  }

  const totalOwed = student.invoices.reduce((sum, invoice) => sum + invoice.amount, 0)
  const totalPaid = student.payments.reduce((sum, payment) => sum + payment.amount, 0)
  const balance = totalOwed - totalPaid

  // Check if student should be flagged as risk
  const overdueInvoices = student.invoices.filter(
    inv => inv.status === 'OVERDUE'
  )
  const riskFlag = overdueInvoices.length >= 2 || balance > student.monthlyTuition * 2

  await prisma.student.update({
    where: { id: studentId },
    data: {
      totalOwed,
      totalPaid,
      balance,
      riskFlag
    }
  })

  return { balance, riskFlag }
}

export async function checkAndUpdateOverdueInvoices(schoolId: string) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const overdueInvoices = await prisma.invoice.findMany({
    where: {
      schoolId,
      status: 'PENDING',
      dueDate: {
        lt: today
      }
    }
  })

  for (const invoice of overdueInvoices) {
    await prisma.invoice.update({
      where: { id: invoice.id },
      data: { status: 'OVERDUE' }
    })

    await updateStudentBalance(invoice.studentId)
  }

  return overdueInvoices.length
}
