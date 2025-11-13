import { prisma } from '@/lib/prisma'
import { sendPaymentReminder, sendOverdueNotice } from './whatsapp-service'
import { checkAndUpdateOverdueInvoices } from './invoice-service'
import { daysBetween } from '@/lib/utils'

export async function runDailyReminderCheck() {
  console.log('Starting daily reminder check...')

  const startTime = new Date()
  let itemsProcessed = 0
  let itemsSucceeded = 0
  let itemsFailed = 0
  const errors: string[] = []

  try {
    // Get all schools with WhatsApp enabled
    const schools = await prisma.school.findMany({
      where: { whatsappEnabled: true }
    })

    console.log(`Found ${schools.length} schools with WhatsApp enabled`)

    for (const school of schools) {
      try {
        // Update overdue invoices first
        await checkAndUpdateOverdueInvoices(school.id)

        const today = new Date()
        today.setHours(0, 0, 0, 0)

        // Calculate reminder date based on school settings
        const reminderDate = new Date(today)
        reminderDate.setDate(reminderDate.getDate() + school.reminderDaysBefore)

        // Find invoices that need reminders (due soon)
        const upcomingInvoices = await prisma.invoice.findMany({
          where: {
            schoolId: school.id,
            status: 'PENDING',
            dueDate: {
              gte: today,
              lte: reminderDate
            },
            reminderSentAt: null // Haven't sent reminder yet
          },
          include: { student: true }
        })

        console.log(`School ${school.name}: ${upcomingInvoices.length} upcoming invoices need reminders`)

        // Send reminders for upcoming due dates
        for (const invoice of upcomingInvoices) {
          itemsProcessed++
          try {
            await sendPaymentReminder(invoice.id)
            itemsSucceeded++
            console.log(`Reminder sent for invoice ${invoice.invoiceNumber}`)
          } catch (error) {
            itemsFailed++
            const errorMsg = `Failed to send reminder for invoice ${invoice.invoiceNumber}: ${error}`
            errors.push(errorMsg)
            console.error(errorMsg)
          }
        }

        // Find overdue invoices that need notices
        const overdueInvoices = await prisma.invoice.findMany({
          where: {
            schoolId: school.id,
            status: 'OVERDUE',
            OR: [
              { overdueSentAt: null }, // Never sent
              {
                // Sent but due for another reminder based on school settings
                overdueSentAt: {
                  lte: new Date(Date.now() - school.overdueReminderDays * 24 * 60 * 60 * 1000)
                }
              }
            ]
          },
          include: { student: true }
        })

        console.log(`School ${school.name}: ${overdueInvoices.length} overdue invoices need notices`)

        // Send overdue notices
        for (const invoice of overdueInvoices) {
          itemsProcessed++
          try {
            await sendOverdueNotice(invoice.id)
            itemsSucceeded++
            console.log(`Overdue notice sent for invoice ${invoice.invoiceNumber}`)
          } catch (error) {
            itemsFailed++
            const errorMsg = `Failed to send overdue notice for invoice ${invoice.invoiceNumber}: ${error}`
            errors.push(errorMsg)
            console.error(errorMsg)
          }
        }
      } catch (error) {
        const errorMsg = `Error processing school ${school.name}: ${error}`
        errors.push(errorMsg)
        console.error(errorMsg)
      }
    }

    // Log automation run
    await prisma.automationLog.create({
      data: {
        jobType: 'DAILY_REMINDER_CHECK',
        status: itemsFailed === 0 ? 'SUCCESS' : 'PARTIAL_SUCCESS',
        itemsProcessed,
        itemsSucceeded,
        itemsFailed,
        details: `Processed ${itemsProcessed} invoices. Succeeded: ${itemsSucceeded}, Failed: ${itemsFailed}`,
        error: errors.length > 0 ? errors.join('\n') : null,
        completedAt: new Date()
      }
    })

    console.log('Daily reminder check completed')
    console.log(`Total processed: ${itemsProcessed}, Succeeded: ${itemsSucceeded}, Failed: ${itemsFailed}`)

    return {
      success: true,
      itemsProcessed,
      itemsSucceeded,
      itemsFailed,
      errors
    }
  } catch (error) {
    console.error('Fatal error in daily reminder check:', error)

    // Log failed automation run
    await prisma.automationLog.create({
      data: {
        jobType: 'DAILY_REMINDER_CHECK',
        status: 'FAILED',
        itemsProcessed,
        itemsSucceeded,
        itemsFailed,
        error: error instanceof Error ? error.message : 'Unknown error',
        completedAt: new Date()
      }
    })

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Function to manually trigger reminder check (for testing or manual runs)
export async function triggerManualReminderCheck() {
  return await runDailyReminderCheck()
}
