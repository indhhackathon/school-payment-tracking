'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { formatDate } from '@/lib/utils'
import { MessageSquare, Search } from 'lucide-react'

interface Message {
  id: string
  type: string
  status: string
  phoneNumber: string
  message: string
  createdAt: string
  sentAt: string | null
  error: string | null
  student: {
    firstName: string
    lastName: string
  }
}

export default function MessagesPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchMessages()
  }, [])

  const fetchMessages = async () => {
    try {
      const response = await fetch('/api/whatsapp/messages')
      const data = await response.json()
      setMessages(data)
    } catch (error) {
      console.error('Error fetching messages:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredMessages = messages.filter(msg =>
    msg.student.firstName.toLowerCase().includes(search.toLowerCase()) ||
    msg.student.lastName.toLowerCase().includes(search.toLowerCase()) ||
    msg.phoneNumber.includes(search) ||
    msg.message.toLowerCase().includes(search.toLowerCase())
  )

  const stats = {
    total: messages.length,
    sent: messages.filter(m => m.status === 'SENT' || m.status === 'DELIVERED').length,
    pending: messages.filter(m => m.status === 'PENDING').length,
    failed: messages.filter(m => m.status === 'FAILED').length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Messages WhatsApp</h1>
        <p className="text-gray-500 mt-1">
          Historique de tous les messages envoyés
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">Total</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.total}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">Envoyés</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{stats.sent}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">En attente</p>
              <p className="text-3xl font-bold text-orange-600 mt-2">{stats.pending}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">Échoués</p>
              <p className="text-3xl font-bold text-red-600 mt-2">{stats.failed}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <Input
          placeholder="Rechercher par nom, téléphone, ou message..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Messages List */}
      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Chargement...</p>
        </div>
      ) : filteredMessages.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">Aucun message trouvé</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredMessages.map((message) => (
            <Card key={message.id}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold">
                        {message.student.firstName} {message.student.lastName}
                      </h3>
                      <span className="text-sm text-gray-500">{message.phoneNumber}</span>
                      <Badge variant="outline">
                        {message.type.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-700 mb-2">{message.message}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>Créé: {formatDate(message.createdAt)}</span>
                      {message.sentAt && (
                        <span>Envoyé: {formatDate(message.sentAt)}</span>
                      )}
                    </div>
                    {message.error && (
                      <p className="text-xs text-red-600 mt-2">Erreur: {message.error}</p>
                    )}
                  </div>
                  <Badge
                    variant={
                      message.status === 'SENT' || message.status === 'DELIVERED'
                        ? 'success'
                        : message.status === 'FAILED'
                        ? 'destructive'
                        : 'secondary'
                    }
                  >
                    {message.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
