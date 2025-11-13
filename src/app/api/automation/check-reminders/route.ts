import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { triggerManualReminderCheck } from '@/lib/services/automation-service'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    console.log('Manual reminder check triggered by:', session.user.email)

    const result = await triggerManualReminderCheck()

    return NextResponse.json(result)
  } catch (error) {
    console.error('POST /api/automation/check-reminders error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la vérification des rappels' },
      { status: 500 }
    )
  }
}
