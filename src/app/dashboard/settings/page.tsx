'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Settings, MessageSquare, DollarSign, Bell } from 'lucide-react'

interface School {
  id: string
  name: string
  address: string | null
  phone: string | null
  email: string | null
  currency: string
  defaultTuition: number
  invoiceDueDay: number
  reminderDaysBefore: number
  overdueReminderDays: number
  whatsappEnabled: boolean
  invoiceTemplate: string | null
  reminderTemplate: string | null
  overdueTemplate: string | null
  confirmationTemplate: string | null
}

export default function SettingsPage() {
  const [school, setSchool] = useState<School | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings')
      const data = await response.json()
      setSchool(data)
    } catch (error) {
      console.error('Error fetching settings:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!school) return

    setSaving(true)
    try {
      const response = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(school)
      })

      if (response.ok) {
        alert('Paramètres enregistrés avec succès!')
      } else {
        alert('Erreur lors de l\'enregistrement')
      }
    } catch (error) {
      alert('Erreur lors de l\'enregistrement')
    } finally {
      setSaving(false)
    }
  }

  const testReminders = async () => {
    if (!confirm('Voulez-vous déclencher une vérification manuelle des rappels ?')) {
      return
    }

    try {
      const response = await fetch('/api/automation/check-reminders', {
        method: 'POST'
      })

      const result = await response.json()
      if (result.success) {
        alert(`Vérification terminée!\nTraités: ${result.itemsProcessed}\nRéussis: ${result.itemsSucceeded}\nÉchoués: ${result.itemsFailed}`)
      } else {
        alert(`Erreur: ${result.error}`)
      }
    } catch (error) {
      alert('Erreur lors du test')
    }
  }

  if (loading || !school) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Chargement...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Paramètres</h1>
        <p className="text-gray-500 mt-1">
          Configurez votre école et les paramètres du système
        </p>
      </div>

      {/* School Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Informations de l'école
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Nom de l'école</Label>
              <Input
                id="name"
                value={school.name}
                onChange={(e) => setSchool({ ...school, name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={school.email || ''}
                onChange={(e) => setSchool({ ...school, email: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="phone">Téléphone</Label>
              <Input
                id="phone"
                value={school.phone || ''}
                onChange={(e) => setSchool({ ...school, phone: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="currency">Devise</Label>
              <Input
                id="currency"
                value={school.currency}
                onChange={(e) => setSchool({ ...school, currency: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="address">Adresse</Label>
            <Input
              id="address"
              value={school.address || ''}
              onChange={(e) => setSchool({ ...school, address: e.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Financial Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5" />
            Paramètres financiers
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="defaultTuition">Frais de scolarité par défaut (MAD)</Label>
              <Input
                id="defaultTuition"
                type="number"
                value={school.defaultTuition}
                onChange={(e) => setSchool({ ...school, defaultTuition: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label htmlFor="invoiceDueDay">Jour d'échéance des factures</Label>
              <Input
                id="invoiceDueDay"
                type="number"
                min="1"
                max="31"
                value={school.invoiceDueDay}
                onChange={(e) => setSchool({ ...school, invoiceDueDay: Number(e.target.value) })}
              />
              <p className="text-xs text-gray-500 mt-1">Jour du mois (1-31)</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Reminder Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Paramètres des rappels
          </CardTitle>
          <CardDescription>
            Configurez la fréquence des rappels automatiques
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="reminderDaysBefore">Rappel avant échéance (jours)</Label>
              <Input
                id="reminderDaysBefore"
                type="number"
                min="1"
                max="30"
                value={school.reminderDaysBefore}
                onChange={(e) => setSchool({ ...school, reminderDaysBefore: Number(e.target.value) })}
              />
              <p className="text-xs text-gray-500 mt-1">
                Envoyer un rappel X jours avant l'échéance
              </p>
            </div>
            <div>
              <Label htmlFor="overdueReminderDays">Fréquence rappel retard (jours)</Label>
              <Input
                id="overdueReminderDays"
                type="number"
                min="1"
                max="30"
                value={school.overdueReminderDays}
                onChange={(e) => setSchool({ ...school, overdueReminderDays: Number(e.target.value) })}
              />
              <p className="text-xs text-gray-500 mt-1">
                Envoyer un rappel tous les X jours pour les retards
              </p>
            </div>
          </div>
          <div>
            <Button onClick={testReminders} variant="outline">
              Tester les rappels maintenant
            </Button>
            <p className="text-xs text-gray-500 mt-2">
              Déclenche manuellement la vérification des rappels
            </p>
          </div>
        </CardContent>
      </Card>

      {/* WhatsApp Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            Paramètres WhatsApp
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="whatsappEnabled"
              checked={school.whatsappEnabled}
              onChange={(e) => setSchool({ ...school, whatsappEnabled: e.target.checked })}
              className="w-4 h-4"
            />
            <Label htmlFor="whatsappEnabled">Activer WhatsApp</Label>
          </div>

          <div>
            <Label htmlFor="invoiceTemplate">Modèle - Nouvelle facture</Label>
            <textarea
              id="invoiceTemplate"
              value={school.invoiceTemplate || ''}
              onChange={(e) => setSchool({ ...school, invoiceTemplate: e.target.value })}
              className="w-full h-24 p-2 border rounded-md"
              placeholder="Variables: {{parentName}}, {{studentName}}, {{amount}}, {{dueDate}}, {{month}}"
            />
          </div>

          <div>
            <Label htmlFor="reminderTemplate">Modèle - Rappel paiement</Label>
            <textarea
              id="reminderTemplate"
              value={school.reminderTemplate || ''}
              onChange={(e) => setSchool({ ...school, reminderTemplate: e.target.value })}
              className="w-full h-24 p-2 border rounded-md"
              placeholder="Variables: {{parentName}}, {{studentName}}, {{amount}}, {{dueDate}}"
            />
          </div>

          <div>
            <Label htmlFor="overdueTemplate">Modèle - Retard de paiement</Label>
            <textarea
              id="overdueTemplate"
              value={school.overdueTemplate || ''}
              onChange={(e) => setSchool({ ...school, overdueTemplate: e.target.value })}
              className="w-full h-24 p-2 border rounded-md"
              placeholder="Variables: {{parentName}}, {{studentName}}, {{amount}}, {{dueDate}}"
            />
          </div>

          <div>
            <Label htmlFor="confirmationTemplate">Modèle - Confirmation paiement</Label>
            <textarea
              id="confirmationTemplate"
              value={school.confirmationTemplate || ''}
              onChange={(e) => setSchool({ ...school, confirmationTemplate: e.target.value })}
              className="w-full h-24 p-2 border rounded-md"
              placeholder="Variables: {{parentName}}, {{studentName}}, {{amount}}"
            />
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving} size="lg">
          {saving ? 'Enregistrement...' : 'Enregistrer les paramètres'}
        </Button>
      </div>
    </div>
  )
}
