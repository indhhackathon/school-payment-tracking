import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createMonthlyInvoices } from '@/lib/services/invoice-service'
import { z } from 'zod'

const createInvoicesSchema = z.object({
  year: z.number().min(2020).max(2100),
  month: z.number().min(1).max(12),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status')
    const studentId = searchParams.get('studentId')
    const monthYear = searchParams.get('monthYear')

    const where: any = {
      schoolId: session.user.schoolId,
    }

    if (status) {
      where.status = status
    }

    if (studentId) {
      where.studentId = studentId
    }

    if (monthYear) {
      where.monthYear = monthYear
    }

    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        student: true,
        payments: true,
      },
      orderBy: { dueDate: 'desc' },
    })

    return NextResponse.json(invoices)
  } catch (error) {
    console.error('GET /api/invoices error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des factures' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const body = await request.json()
    const validated = createInvoicesSchema.parse(body)

    const invoices = await createMonthlyInvoices(
      session.user.schoolId,
      validated.year,
      validated.month
    )

    // Create audit log
    await prisma.auditLog.create({
      data: {
        schoolId: session.user.schoolId,
        userId: session.user.id,
        action: 'INVOICES_CREATED',
        entity: 'Invoice',
        details: `${invoices.length} factures créées pour ${validated.month}/${validated.year}`,
      }
    })

    return NextResponse.json(
      { success: true, count: invoices.length, invoices },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Données invalides', details: error.errors },
        { status: 400 }
      )
    }
    console.error('POST /api/invoices error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur lors de la création des factures' },
      { status: 500 }
    )
  }
}
