import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const settingsSchema = z.object({
  name: z.string().min(1).optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  currency: z.string().optional(),
  defaultTuition: z.number().min(0).optional(),
  invoiceDueDay: z.number().min(1).max(31).optional(),
  reminderDaysBefore: z.number().min(1).max(30).optional(),
  overdueReminderDays: z.number().min(1).max(30).optional(),
  whatsappEnabled: z.boolean().optional(),
  invoiceTemplate: z.string().optional(),
  reminderTemplate: z.string().optional(),
  overdueTemplate: z.string().optional(),
  confirmationTemplate: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const school = await prisma.school.findUnique({
      where: { id: session.user.schoolId }
    })

    if (!school) {
      return NextResponse.json({ error: 'École non trouvée' }, { status: 404 })
    }

    return NextResponse.json(school)
  } catch (error) {
    console.error('GET /api/settings error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des paramètres' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const body = await request.json()
    const validated = settingsSchema.parse(body)

    const updateData: any = { ...validated }
    if (validated.email === '') {
      updateData.email = null
    }

    const school = await prisma.school.update({
      where: { id: session.user.schoolId },
      data: updateData
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        schoolId: session.user.schoolId,
        userId: session.user.id,
        action: 'SETTINGS_UPDATED',
        entity: 'School',
        entityId: school.id,
        details: 'Paramètres de l\'école mis à jour',
      }
    })

    return NextResponse.json(school)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Données invalides', details: error.errors },
        { status: 400 }
      )
    }
    console.error('PATCH /api/settings error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour des paramètres' },
      { status: 500 }
    )
  }
}
