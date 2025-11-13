import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { updateInvoiceStatus } from '@/lib/services/invoice-service'
import { z } from 'zod'

const paymentSchema = z.object({
  invoiceId: z.string(),
  amount: z.number().positive('Montant invalide'),
  paymentDate: z.string().optional(),
  paymentMethod: z.string().optional(),
  reference: z.string().optional(),
  notes: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const body = await request.json()
    const validated = paymentSchema.parse(body)

    // Verify invoice belongs to school
    const invoice = await prisma.invoice.findFirst({
      where: {
        id: validated.invoiceId,
        schoolId: session.user.schoolId,
      },
      include: { student: true }
    })

    if (!invoice) {
      return NextResponse.json({ error: 'Facture non trouvée' }, { status: 404 })
    }

    // Create payment
    const payment = await prisma.payment.create({
      data: {
        invoiceId: validated.invoiceId,
        studentId: invoice.studentId,
        amount: validated.amount,
        paymentDate: validated.paymentDate ? new Date(validated.paymentDate) : new Date(),
        paymentMethod: validated.paymentMethod,
        reference: validated.reference,
        notes: validated.notes,
      }
    })

    // Update invoice status
    const { status, totalPaid } = await updateInvoiceStatus(validated.invoiceId)

    // Create audit log
    await prisma.auditLog.create({
      data: {
        schoolId: session.user.schoolId,
        userId: session.user.id,
        action: 'PAYMENT_RECEIVED',
        entity: 'Payment',
        entityId: payment.id,
        details: `Paiement de ${validated.amount} MAD reçu pour ${invoice.student.firstName} ${invoice.student.lastName}`,
      }
    })

    return NextResponse.json(
      { success: true, payment, invoiceStatus: status, totalPaid },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Données invalides', details: error.errors },
        { status: 400 }
      )
    }
    console.error('POST /api/payments error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de l\'enregistrement du paiement' },
      { status: 500 }
    )
  }
}
