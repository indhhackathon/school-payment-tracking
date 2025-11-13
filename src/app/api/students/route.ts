import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const studentSchema = z.object({
  firstName: z.string().min(1, 'Prénom requis'),
  lastName: z.string().min(1, 'Nom requis'),
  dateOfBirth: z.string().optional(),
  grade: z.string().optional(),
  studentId: z.string().optional(),
  parentName: z.string().min(1, 'Nom du parent requis'),
  parentPhone: z.string().min(10, 'Téléphone requis'),
  parentEmail: z.string().email('Email invalide').optional().or(z.literal('')),
  secondaryPhone: z.string().optional(),
  monthlyTuition: z.number().min(0, 'Frais de scolarité requis'),
  notes: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const search = searchParams.get('search') || ''
    const active = searchParams.get('active')

    const where: any = {
      schoolId: session.user.schoolId,
    }

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { parentName: { contains: search, mode: 'insensitive' } },
        { parentPhone: { contains: search } },
        { studentId: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (active !== null) {
      where.active = active === 'true'
    }

    const students = await prisma.student.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            invoices: true,
            payments: true,
          }
        }
      }
    })

    return NextResponse.json(students)
  } catch (error) {
    console.error('GET /api/students error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des élèves' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const body = await request.json()
    const validated = studentSchema.parse(body)

    const student = await prisma.student.create({
      data: {
        ...validated,
        dateOfBirth: validated.dateOfBirth ? new Date(validated.dateOfBirth) : null,
        parentEmail: validated.parentEmail || null,
        schoolId: session.user.schoolId,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        schoolId: session.user.schoolId,
        userId: session.user.id,
        action: 'STUDENT_CREATED',
        entity: 'Student',
        entityId: student.id,
        details: `Élève ${student.firstName} ${student.lastName} créé`,
      }
    })

    return NextResponse.json(student, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Données invalides', details: error.errors },
        { status: 400 }
      )
    }
    console.error('POST /api/students error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la création de l\'élève' },
      { status: 500 }
    )
  }
}
