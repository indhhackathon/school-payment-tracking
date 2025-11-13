import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  FileText,
  CheckCircle,
  XCircle,
  AlertTriangle,
  TrendingUp,
  Users
} from 'lucide-react'

async function getDashboardData(schoolId: string) {
  const [
    totalStudents,
    activeStudents,
    totalInvoices,
    paidInvoices,
    unpaidInvoices,
    overdueInvoices,
    recentInvoices,
    riskStudents
  ] = await Promise.all([
    prisma.student.count({ where: { schoolId } }),
    prisma.student.count({ where: { schoolId, active: true } }),
    prisma.invoice.count({ where: { schoolId } }),
    prisma.invoice.count({ where: { schoolId, status: 'PAID' } }),
    prisma.invoice.count({ where: { schoolId, status: 'PENDING' } }),
    prisma.invoice.count({ where: { schoolId, status: 'OVERDUE' } }),
    prisma.invoice.findMany({
      where: { schoolId },
      include: { student: true },
      orderBy: { createdAt: 'desc' },
      take: 5
    }),
    prisma.student.findMany({
      where: { schoolId, riskFlag: true, active: true },
      take: 5
    })
  ])

  const totalRevenue = await prisma.invoice.aggregate({
    where: { schoolId, status: 'PAID' },
    _sum: { paidAmount: true }
  })

  const overdueAmount = await prisma.invoice.aggregate({
    where: { schoolId, status: 'OVERDUE' },
    _sum: { amount: true }
  })

  return {
    totalStudents,
    activeStudents,
    totalInvoices,
    paidInvoices,
    unpaidInvoices,
    overdueInvoices,
    totalRevenue: totalRevenue._sum.paidAmount || 0,
    overdueAmount: overdueAmount._sum.amount || 0,
    recentInvoices,
    riskStudents
  }
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  const data = await getDashboardData(session!.user.schoolId)

  const stats = [
    {
      title: 'Élèves actifs',
      value: data.activeStudents,
      subtitle: `sur ${data.totalStudents} total`,
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100'
    },
    {
      title: 'Factures totales',
      value: data.totalInvoices,
      subtitle: `${data.paidInvoices} payées`,
      icon: FileText,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100'
    },
    {
      title: 'Factures payées',
      value: data.paidInvoices,
      subtitle: formatCurrency(data.totalRevenue),
      icon: CheckCircle,
      color: 'text-green-600',
      bgColor: 'bg-green-100'
    },
    {
      title: 'Factures impayées',
      value: data.unpaidInvoices,
      subtitle: `${data.overdueInvoices} en retard`,
      icon: XCircle,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100'
    },
    {
      title: 'Montant en retard',
      value: formatCurrency(data.overdueAmount),
      subtitle: `${data.overdueInvoices} factures`,
      icon: AlertTriangle,
      color: 'text-red-600',
      bgColor: 'bg-red-100'
    },
    {
      title: 'Revenu total',
      value: formatCurrency(data.totalRevenue),
      subtitle: 'Tous paiements',
      icon: TrendingUp,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-100'
    }
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Tableau de bord</h1>
        <p className="text-gray-500 mt-1">
          Vue d'ensemble de votre système de paiement
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">
                    {stat.title}
                  </p>
                  <p className="text-2xl font-bold text-gray-900 mt-2">
                    {stat.value}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {stat.subtitle}
                  </p>
                </div>
                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Invoices */}
        <Card>
          <CardHeader>
            <CardTitle>Factures récentes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.recentInvoices.length === 0 ? (
                <p className="text-sm text-gray-500">Aucune facture</p>
              ) : (
                data.recentInvoices.map((invoice) => (
                  <div
                    key={invoice.id}
                    className="flex items-center justify-between pb-4 border-b last:border-0"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-sm">
                        {invoice.student.firstName} {invoice.student.lastName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {invoice.invoiceNumber} • {formatDate(invoice.dueDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-sm">
                        {formatCurrency(invoice.amount)}
                      </p>
                      <Badge
                        variant={
                          invoice.status === 'PAID'
                            ? 'success'
                            : invoice.status === 'OVERDUE'
                            ? 'destructive'
                            : 'warning'
                        }
                        className="text-xs"
                      >
                        {invoice.status === 'PAID'
                          ? 'Payée'
                          : invoice.status === 'OVERDUE'
                          ? 'En retard'
                          : 'En attente'}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Risk Students */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              Élèves à risque
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.riskStudents.length === 0 ? (
                <p className="text-sm text-gray-500">Aucun élève à risque</p>
              ) : (
                data.riskStudents.map((student) => (
                  <div
                    key={student.id}
                    className="flex items-center justify-between pb-4 border-b last:border-0"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-sm">
                        {student.firstName} {student.lastName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {student.parentName} • {student.parentPhone}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-sm text-red-600">
                        {formatCurrency(student.balance)}
                      </p>
                      <p className="text-xs text-gray-500">Solde dû</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
