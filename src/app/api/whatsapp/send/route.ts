import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { sendWhatsAppMessage } from '@/lib/services/whatsapp-service'
import { z } from 'zod'

const sendMessageSchema = z.object({
  studentId: z.string(),
  message: z.string().min(1, 'Message requis'),
  phoneNumber: z.string().min(10, 'Numéro de téléphone invalide'),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const body = await request.json()
    const validated = sendMessageSchema.parse(body)

    // Verify student belongs to school
    const { prisma } = await import('@/lib/prisma')
    const student = await prisma.student.findFirst({
      where: {
        id: validated.studentId,
        schoolId: session.user.schoolId,
      }
    })

    if (!student) {
      return NextResponse.json({ error: 'Élève non trouvé' }, { status: 404 })
    }

    // Send manual message (using empty variables for manual messages)
    const result = await sendWhatsAppMessage({
      schoolId: session.user.schoolId,
      studentId: validated.studentId,
      type: 'MANUAL',
      phoneNumber: validated.phoneNumber,
      variables: { message: validated.message }
    })

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Erreur lors de l\'envoi du message' },
        { status: 500 }
      )
    }

    // Create audit log
    await prisma.auditLog.create({
      data: {
        schoolId: session.user.schoolId,
        userId: session.user.id,
        action: 'WHATSAPP_MESSAGE_SENT',
        entity: 'WhatsAppMessage',
        entityId: result.messageId,
        details: `Message manuel envoyé à ${student.firstName} ${student.lastName}`,
      }
    })

    return NextResponse.json({ success: true, messageId: result.messageId })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Données invalides', details: error.errors },
        { status: 400 }
      )
    }
    console.error('POST /api/whatsapp/send error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de l\'envoi du message' },
      { status: 500 }
    )
  }
}
