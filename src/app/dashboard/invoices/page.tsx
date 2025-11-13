'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { formatCurrency, formatDate } from '@/lib/utils'
import { FileText, Plus, Search, Filter } from 'lucide-react'

interface Invoice {
  id: string
  invoiceNumber: string
  amount: number
  paidAmount: number
  dueDate: string
  monthYear: string
  description: string | null
  status: string
  student: {
    firstName: string
    lastName: string
    parentPhone: string
  }
  payments: any[]
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string | null>(null)

  useEffect(() => {
    fetchInvoices()
  }, [filter])

  const fetchInvoices = async () => {
    try {
      const params = new URLSearchParams()
      if (filter) params.append('status', filter)

      const response = await fetch(`/api/invoices?${params}`)
      const data = await response.json()
      setInvoices(data)
    } catch (error) {
      console.error('Error fetching invoices:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateMonthlyInvoices = async () => {
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth() + 1

    if (!confirm(`Créer les factures pour ${month}/${year} ?`)) {
      return
    }

    try {
      const response = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year, month })
      })

      if (response.ok) {
        alert('Factures créées avec succès!')
        fetchInvoices()
      } else {
        const error = await response.json()
        alert(error.error || 'Erreur lors de la création des factures')
      }
    } catch (error) {
      alert('Erreur lors de la création des factures')
    }
  }

  const stats = {
    total: invoices.length,
    paid: invoices.filter(i => i.status === 'PAID').length,
    pending: invoices.filter(i => i.status === 'PENDING').length,
    overdue: invoices.filter(i => i.status === 'OVERDUE').length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Factures</h1>
          <p className="text-gray-500 mt-1">
            Gérez toutes les factures et paiements
          </p>
        </div>
        <Button onClick={handleCreateMonthlyInvoices}>
          <Plus className="w-4 h-4 mr-2" />
          Créer factures mensuelles
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="cursor-pointer" onClick={() => setFilter(null)}>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">Total</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.total}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer" onClick={() => setFilter('PAID')}>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">Payées</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{stats.paid}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer" onClick={() => setFilter('PENDING')}>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">En attente</p>
              <p className="text-3xl font-bold text-orange-600 mt-2">{stats.pending}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer" onClick={() => setFilter('OVERDUE')}>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">En retard</p>
              <p className="text-3xl font-bold text-red-600 mt-2">{stats.overdue}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Badge */}
      {filter && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">Filtre actif:</span>
          <Badge variant="outline" className="cursor-pointer" onClick={() => setFilter(null)}>
            {filter === 'PAID' ? 'Payées' : filter === 'PENDING' ? 'En attente' : 'En retard'} ✕
          </Badge>
        </div>
      )}

      {/* Invoices List */}
      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Chargement...</p>
        </div>
      ) : invoices.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">Aucune facture trouvée</p>
            <Button onClick={handleCreateMonthlyInvoices} className="mt-4">
              <Plus className="w-4 h-4 mr-2" />
              Créer les factures du mois
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {invoices.map((invoice) => (
            <Card key={invoice.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <div>
                        <h3 className="font-semibold text-lg">
                          {invoice.student.firstName} {invoice.student.lastName}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {invoice.invoiceNumber} • {invoice.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-sm text-gray-500">Échéance</p>
                      <p className="font-medium">{formatDate(invoice.dueDate)}</p>
                    </div>

                    <div className="text-right">
                      <p className="text-sm text-gray-500">Montant</p>
                      <p className="font-semibold text-lg">
                        {formatCurrency(invoice.amount)}
                      </p>
                      {invoice.paidAmount > 0 && (
                        <p className="text-xs text-green-600">
                          {formatCurrency(invoice.paidAmount)} payé
                        </p>
                      )}
                    </div>

                    <div>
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

                    <Button size="sm">Détails</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
