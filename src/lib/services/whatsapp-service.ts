import { prisma } from '@/lib/prisma'
import { parseTemplate, formatCurrency, formatDate } from '@/lib/utils'

interface MessageData {
  schoolId: string
  studentId: string
  invoiceId?: string
  type: 'INVOICE_CREATED' | 'PAYMENT_REMINDER' | 'OVERDUE_NOTICE' | 'PAYMENT_CONFIRMATION' | 'MANUAL'
  phoneNumber: string
  variables: Record<string, string>
}

export async function sendWhatsAppMessage(data: MessageData) {
  try {
    const school = await prisma.school.findUnique({
      where: { id: data.schoolId }
    })

    if (!school) {
      throw new Error('School not found')
    }

    if (!school.whatsappEnabled) {
      console.log('WhatsApp not enabled for this school')
      return { success: false, error: 'WhatsApp not enabled' }
    }

    // Get template based on message type
    let template = ''
    switch (data.type) {
      case 'INVOICE_CREATED':
        template = school.invoiceTemplate || ''
        break
      case 'PAYMENT_REMINDER':
        template = school.reminderTemplate || ''
        break
      case 'OVERDUE_NOTICE':
        template = school.overdueTemplate || ''
        break
      case 'PAYMENT_CONFIRMATION':
        template = school.confirmationTemplate || ''
        break
      default:
        template = ''
    }

    if (!template) {
      throw new Error('Template not configured')
    }

    // Parse template with variables
    const message = parseTemplate(template, data.variables)

    // Create message record
    const whatsappMessage = await prisma.whatsAppMessage.create({
      data: {
        schoolId: data.schoolId,
        studentId: data.studentId,
        invoiceId: data.invoiceId,
        type: data.type,
        phoneNumber: data.phoneNumber,
        message,
        status: 'PENDING'
      }
    })

    // TODO: Integrate with actual WhatsApp Business API
    // For now, we'll simulate sending
    // In production, you would use:
    // - WhatsApp Business API (official)
    // - Twilio WhatsApp API
    // - Other WhatsApp service providers

    try {
      // Simulate API call
      await simulateWhatsAppSend(data.phoneNumber, message)

      // Update message status
      await prisma.whatsAppMessage.update({
        where: { id: whatsappMessage.id },
        data: {
          status: 'SENT',
          sentAt: new Date()
        }
      })

      return { success: true, messageId: whatsappMessage.id }
    } catch (error) {
      // Update message status to failed
      await prisma.whatsAppMessage.update({
        where: { id: whatsappMessage.id },
        data: {
          status: 'FAILED',
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      })

      throw error
    }
  } catch (error) {
    console.error('Error sending WhatsApp message:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

async function simulateWhatsAppSend(phoneNumber: string, message: string) {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 1000))

  // Log the message (in development)
  console.log('=== WhatsApp Message (Simulated) ===')
  console.log('To:', phoneNumber)
  console.log('Message:', message)
  console.log('====================================')

  // In production, replace this with actual WhatsApp API call
  // Example with Twilio:
  // await twilioClient.messages.create({
  //   from: 'whatsapp:+14155238886',
  //   to: `whatsapp:${phoneNumber}`,
  //   body: message
  // })

  return { success: true }
}

export async function sendInvoiceNotification(invoiceId: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      student: true,
      school: true
    }
  })

  if (!invoice) {
    throw new Error('Invoice not found')
  }

  const variables = {
    parentName: invoice.student.parentName,
    studentName: `${invoice.student.firstName} ${invoice.student.lastName}`,
    amount: formatCurrency(invoice.amount),
    dueDate: formatDate(invoice.dueDate),
    month: new Date(invoice.dueDate).toLocaleDateString('fr-MA', { month: 'long', year: 'numeric' }),
    invoiceNumber: invoice.invoiceNumber
  }

  return await sendWhatsAppMessage({
    schoolId: invoice.schoolId,
    studentId: invoice.studentId,
    invoiceId: invoice.id,
    type: 'INVOICE_CREATED',
    phoneNumber: invoice.student.parentPhone,
    variables
  })
}

export async function sendPaymentReminder(invoiceId: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      student: true,
      school: true
    }
  })

  if (!invoice) {
    throw new Error('Invoice not found')
  }

  const variables = {
    parentName: invoice.student.parentName,
    studentName: `${invoice.student.firstName} ${invoice.student.lastName}`,
    amount: formatCurrency(invoice.amount - invoice.paidAmount),
    dueDate: formatDate(invoice.dueDate),
    invoiceNumber: invoice.invoiceNumber
  }

  await prisma.invoice.update({
    where: { id: invoiceId },
    data: { reminderSentAt: new Date() }
  })

  return await sendWhatsAppMessage({
    schoolId: invoice.schoolId,
    studentId: invoice.studentId,
    invoiceId: invoice.id,
    type: 'PAYMENT_REMINDER',
    phoneNumber: invoice.student.parentPhone,
    variables
  })
}

export async function sendOverdueNotice(invoiceId: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      student: true,
      school: true
    }
  })

  if (!invoice) {
    throw new Error('Invoice not found')
  }

  const variables = {
    parentName: invoice.student.parentName,
    studentName: `${invoice.student.firstName} ${invoice.student.lastName}`,
    amount: formatCurrency(invoice.amount - invoice.paidAmount),
    dueDate: formatDate(invoice.dueDate),
    invoiceNumber: invoice.invoiceNumber
  }

  await prisma.invoice.update({
    where: { id: invoiceId },
    data: { overdueSentAt: new Date() }
  })

  return await sendWhatsAppMessage({
    schoolId: invoice.schoolId,
    studentId: invoice.studentId,
    invoiceId: invoice.id,
    type: 'OVERDUE_NOTICE',
    phoneNumber: invoice.student.parentPhone,
    variables
  })
}

export async function sendPaymentConfirmation(paymentId: string) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      student: true,
      invoice: {
        include: { school: true }
      }
    }
  })

  if (!payment) {
    throw new Error('Payment not found')
  }

  const variables = {
    parentName: payment.student.parentName,
    studentName: `${payment.student.firstName} ${payment.student.lastName}`,
    amount: formatCurrency(payment.amount),
    date: formatDate(payment.paymentDate),
    invoiceNumber: payment.invoice.invoiceNumber
  }

  return await sendWhatsAppMessage({
    schoolId: payment.invoice.schoolId,
    studentId: payment.studentId,
    invoiceId: payment.invoiceId,
    type: 'PAYMENT_CONFIRMATION',
    phoneNumber: payment.student.parentPhone,
    variables
  })
}
