import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const studentUpdateSchema = z.object({
  firstName: z.string().min(1, 'Prénom requis').optional(),
  lastName: z.string().min(1, 'Nom requis').optional(),
  dateOfBirth: z.string().optional(),
  grade: z.string().optional(),
  studentId: z.string().optional(),
  parentName: z.string().min(1, 'Nom du parent requis').optional(),
  parentPhone: z.string().min(10, 'Téléphone requis').optional(),
  parentEmail: z.string().email('Email invalide').optional().or(z.literal('')),
  secondaryPhone: z.string().optional(),
  monthlyTuition: z.number().min(0, 'Frais de scolarité requis').optional(),
  notes: z.string().optional(),
  active: z.boolean().optional(),
  riskFlag: z.boolean().optional(),
})

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const student = await prisma.student.findFirst({
      where: {
        id: params.id,
        schoolId: session.user.schoolId,
      },
      include: {
        invoices: {
          orderBy: { dueDate: 'desc' },
          take: 10
        },
        payments: {
          orderBy: { paymentDate: 'desc' },
          take: 10
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 20
        }
      }
    })

    if (!student) {
      return NextResponse.json({ error: 'Élève non trouvé' }, { status: 404 })
    }

    return NextResponse.json(student)
  } catch (error) {
    console.error('GET /api/students/[id] error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération de l\'élève' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const body = await request.json()
    const validated = studentUpdateSchema.parse(body)

    // Verify student belongs to school
    const existingStudent = await prisma.student.findFirst({
      where: {
        id: params.id,
        schoolId: session.user.schoolId,
      }
    })

    if (!existingStudent) {
      return NextResponse.json({ error: 'Élève non trouvé' }, { status: 404 })
    }

    const updateData: any = { ...validated }
    if (validated.dateOfBirth) {
      updateData.dateOfBirth = new Date(validated.dateOfBirth)
    }
    if (validated.parentEmail === '') {
      updateData.parentEmail = null
    }

    const student = await prisma.student.update({
      where: { id: params.id },
      data: updateData,
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        schoolId: session.user.schoolId,
        userId: session.user.id,
        action: 'STUDENT_UPDATED',
        entity: 'Student',
        entityId: student.id,
        details: `Élève ${student.firstName} ${student.lastName} mis à jour`,
      }
    })

    return NextResponse.json(student)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Données invalides', details: error.errors },
        { status: 400 }
      )
    }
    console.error('PATCH /api/students/[id] error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour de l\'élève' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    // Verify student belongs to school
    const existingStudent = await prisma.student.findFirst({
      where: {
        id: params.id,
        schoolId: session.user.schoolId,
      }
    })

    if (!existingStudent) {
      return NextResponse.json({ error: 'Élève non trouvé' }, { status: 404 })
    }

    await prisma.student.delete({
      where: { id: params.id },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        schoolId: session.user.schoolId,
        userId: session.user.id,
        action: 'STUDENT_DELETED',
        entity: 'Student',
        entityId: params.id,
        details: `Élève ${existingStudent.firstName} ${existingStudent.lastName} supprimé`,
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/students/[id] error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la suppression de l\'élève' },
      { status: 500 }
    )
  }
}
