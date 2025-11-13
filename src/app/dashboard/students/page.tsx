'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import { Search, Plus, User } from 'lucide-react'

interface Student {
  id: string
  firstName: string
  lastName: string
  studentId: string | null
  grade: string | null
  parentName: string
  parentPhone: string
  monthlyTuition: number
  balance: number
  active: boolean
  riskFlag: boolean
  _count: {
    invoices: number
    payments: number
  }
}

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStudents()
  }, [search])

  const fetchStudents = async () => {
    try {
      const params = new URLSearchParams()
      if (search) params.append('search', search)

      const response = await fetch(`/api/students?${params}`)
      const data = await response.json()
      setStudents(data)
    } catch (error) {
      console.error('Error fetching students:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Élèves</h1>
          <p className="text-gray-500 mt-1">
            Gérez les informations des élèves et leurs paiements
          </p>
        </div>
        <Link href="/dashboard/students/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Nouvel élève
          </Button>
        </Link>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <Input
            placeholder="Rechercher par nom, téléphone, ID élève..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Students List */}
      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Chargement...</p>
        </div>
      ) : students.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">
              {search ? 'Aucun élève trouvé' : 'Aucun élève enregistré'}
            </p>
            {!search && (
              <Link href="/dashboard/students/new">
                <Button className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Ajouter votre premier élève
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {students.map((student) => (
            <Link key={student.id} href={`/dashboard/students/${student.id}`}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-blue-600 font-semibold text-lg">
                            {student.firstName[0]}{student.lastName[0]}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg">
                            {student.firstName} {student.lastName}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            {student.studentId && (
                              <span className="text-sm text-gray-500">
                                ID: {student.studentId}
                              </span>
                            )}
                            {student.grade && (
                              <span className="text-sm text-gray-500">
                                • {student.grade}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-sm text-gray-500">Parent</p>
                        <p className="font-medium">{student.parentName}</p>
                        <p className="text-sm text-gray-600">{student.parentPhone}</p>
                      </div>

                      <div className="text-right">
                        <p className="text-sm text-gray-500">Scolarité mensuelle</p>
                        <p className="font-semibold text-lg">
                          {formatCurrency(student.monthlyTuition)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-sm text-gray-500">Solde</p>
                        <p className={`font-semibold text-lg ${
                          student.balance > 0 ? 'text-red-600' : 'text-green-600'
                        }`}>
                          {formatCurrency(student.balance)}
                        </p>
                        {student.riskFlag && (
                          <Badge variant="destructive" className="mt-1">
                            À risque
                          </Badge>
                        )}
                      </div>

                      <div className="text-center">
                        <p className="text-sm text-gray-500">Factures</p>
                        <p className="font-semibold text-2xl text-gray-900">
                          {student._count.invoices}
                        </p>
                      </div>

                      <div>
                        <Badge variant={student.active ? 'success' : 'secondary'}>
                          {student.active ? 'Actif' : 'Inactif'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
