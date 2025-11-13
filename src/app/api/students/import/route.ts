import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import * as XLSX from 'xlsx'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'Fichier requis' }, { status: 400 })
    }

    // Read file buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Parse Excel file
    const workbook = XLSX.read(buffer, { type: 'buffer' })
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    const data = XLSX.utils.sheet_to_json(worksheet)

    if (data.length === 0) {
      return NextResponse.json({ error: 'Fichier vide' }, { status: 400 })
    }

    const results = {
      total: data.length,
      success: 0,
      failed: 0,
      errors: [] as string[]
    }

    // Process each row
    for (const [index, row] of data.entries()) {
      try {
        const rowData: any = row

        // Validate required fields
        if (!rowData.firstName || !rowData.lastName || !rowData.parentName || !rowData.parentPhone) {
          results.failed++
          results.errors.push(`Ligne ${index + 2}: Champs obligatoires manquants`)
          continue
        }

        // Create student
        await prisma.student.create({
          data: {
            firstName: String(rowData.firstName).trim(),
            lastName: String(rowData.lastName).trim(),
            dateOfBirth: rowData.dateOfBirth ? new Date(rowData.dateOfBirth) : null,
            grade: rowData.grade ? String(rowData.grade).trim() : null,
            studentId: rowData.studentId ? String(rowData.studentId).trim() : null,
            parentName: String(rowData.parentName).trim(),
            parentPhone: String(rowData.parentPhone).trim(),
            parentEmail: rowData.parentEmail ? String(rowData.parentEmail).trim() : null,
            secondaryPhone: rowData.secondaryPhone ? String(rowData.secondaryPhone).trim() : null,
            monthlyTuition: rowData.monthlyTuition ? Number(rowData.monthlyTuition) : 0,
            notes: rowData.notes ? String(rowData.notes).trim() : null,
            schoolId: session.user.schoolId,
          }
        })

        results.success++
      } catch (error) {
        results.failed++
        results.errors.push(`Ligne ${index + 2}: ${error instanceof Error ? error.message : 'Erreur inconnue'}`)
      }
    }

    // Create audit log
    await prisma.auditLog.create({
      data: {
        schoolId: session.user.schoolId,
        userId: session.user.id,
        action: 'STUDENTS_IMPORTED',
        entity: 'Student',
        details: `Import: ${results.success} réussis, ${results.failed} échoués sur ${results.total} total`,
      }
    })

    return NextResponse.json(results)
  } catch (error) {
    console.error('POST /api/students/import error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de l\'import', details: error instanceof Error ? error.message : 'Erreur inconnue' },
      { status: 500 }
    )
  }
}
