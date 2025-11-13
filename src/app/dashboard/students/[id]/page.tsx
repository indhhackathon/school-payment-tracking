'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  User,
  Phone,
  Mail,
  Calendar,
  CreditCard,
  FileText,
  MessageSquare,
  Edit,
  ArrowLeft
} from 'lucide-react'
import Link from 'next/link'

interface StudentDetail {
  id: string
  firstName: string
  lastName: string
  studentId: string | null
  dateOfBirth: string | null
  grade: string | null
  parentName: string
  parentPhone: string
  parentEmail: string | null
  secondaryPhone: string | null
  monthlyTuition: number
  balance: number
  totalPaid: number
  totalOwed: number
  active: boolean
  riskFlag: boolean
  notes: string | null
  invoices: any[]
  payments: any[]
  messages: any[]
}

export default function StudentDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [student, setStudent] = useState<StudentDetail | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStudent()
  }, [params.id])

  const fetchStudent = async () => {
    try {
      const response = await fetch(`/api/students/${params.id}`)
      if (response.ok) {
        const data = await response.json()
        setStudent(data)
      } else {
        router.push('/dashboard/students')
      }
    } catch (error) {
      console.error('Error fetching student:', error)
      router.push('/dashboard/students')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Chargement...</p>
      </div>
    )
  }

  if (!student) {
    return null
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/students">
            <Button variant="outline" size="icon">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {student.firstName} {student.lastName}
            </h1>
            <div className="flex items-center gap-2 mt-1">
              {student.studentId && (
                <span className="text-sm text-gray-500">ID: {student.studentId}</span>
              )}
              {student.grade && (
                <span className="text-sm text-gray-500">• {student.grade}</span>
              )}
              <Badge variant={student.active ? 'success' : 'secondary'}>
                {student.active ? 'Actif' : 'Inactif'}
              </Badge>
              {student.riskFlag && (
                <Badge variant="destructive">À risque</Badge>
              )}
            </div>
          </div>
        </div>
        <Button>
          <Edit className="w-4 h-4 mr-2" />
          Modifier
        </Button>
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Scolarité mensuelle</p>
                <p className="text-2xl font-bold mt-1">
                  {formatCurrency(student.monthlyTuition)}
                </p>
              </div>
              <CreditCard className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total payé</p>
                <p className="text-2xl font-bold text-green-600 mt-1">
                  {formatCurrency(student.totalPaid)}
                </p>
              </div>
              <CreditCard className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total dû</p>
                <p className="text-2xl font-bold text-orange-600 mt-1">
                  {formatCurrency(student.totalOwed)}
                </p>
              </div>
              <FileText className="w-8 h-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Solde actuel</p>
                <p className={`text-2xl font-bold mt-1 ${
                  student.balance > 0 ? 'text-red-600' : 'text-green-600'
                }`}>
                  {formatCurrency(student.balance)}
                </p>
              </div>
              <CreditCard className="w-8 h-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Info */}
        <div className="space-y-6">
          {/* Personal Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Informations personnelles
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {student.dateOfBirth && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span className="text-sm">
                    Né(e) le {formatDate(student.dateOfBirth)}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Parent Information */}
          <Card>
            <CardHeader>
              <CardTitle>Contact parent</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-gray-500">Nom</p>
                <p className="font-medium">{student.parentName}</p>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-gray-400" />
                <span className="text-sm">{student.parentPhone}</span>
              </div>
              {student.parentEmail && (
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-gray-400" />
                  <span className="text-sm">{student.parentEmail}</span>
                </div>
              )}
              {student.secondaryPhone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-gray-400" />
                  <span className="text-sm">{student.secondaryPhone}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Notes */}
          {student.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-700">{student.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - Activity */}
        <div className="lg:col-span-2 space-y-6">
          {/* Invoices */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Factures récentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              {student.invoices.length === 0 ? (
                <p className="text-sm text-gray-500">Aucune facture</p>
              ) : (
                <div className="space-y-3">
                  {student.invoices.map((invoice: any) => (
                    <div
                      key={invoice.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{invoice.invoiceNumber}</p>
                        <p className="text-sm text-gray-500">
                          Échéance: {formatDate(invoice.dueDate)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">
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
                        >
                          {invoice.status === 'PAID'
                            ? 'Payée'
                            : invoice.status === 'OVERDUE'
                            ? 'En retard'
                            : 'En attente'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payments */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Paiements récents
              </CardTitle>
            </CardHeader>
            <CardContent>
              {student.payments.length === 0 ? (
                <p className="text-sm text-gray-500">Aucun paiement</p>
              ) : (
                <div className="space-y-3">
                  {student.payments.map((payment: any) => (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div>
                        <p className="font-medium">
                          Paiement - {formatDate(payment.paymentDate)}
                        </p>
                        {payment.paymentMethod && (
                          <p className="text-sm text-gray-500">
                            {payment.paymentMethod}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-green-600">
                          {formatCurrency(payment.amount)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* WhatsApp Messages */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Historique des messages
              </CardTitle>
            </CardHeader>
            <CardContent>
              {student.messages.length === 0 ? (
                <p className="text-sm text-gray-500">Aucun message</p>
              ) : (
                <div className="space-y-3">
                  {student.messages.map((message: any) => (
                    <div
                      key={message.id}
                      className="p-3 border rounded-lg"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Badge variant="outline">
                          {message.type.replace(/_/g, ' ')}
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {formatDate(message.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{message.message}</p>
                      <div className="mt-2">
                        <Badge
                          variant={
                            message.status === 'DELIVERED'
                              ? 'success'
                              : message.status === 'FAILED'
                              ? 'destructive'
                              : 'secondary'
                          }
                          className="text-xs"
                        >
                          {message.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
