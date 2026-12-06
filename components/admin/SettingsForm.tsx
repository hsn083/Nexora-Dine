'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/client-api'
import { toast } from '@/hooks/use-toast'

type Settings = {
  name: string; description?: string; phone?: string; address?: string; currency?: string
  taxRate?: number; serviceCharge?: number; openingTime?: string; closingTime?: string; isAvailable?: boolean
}

export default function SettingsForm({ initial, canEdit }: { initial: Settings; canEdit: boolean }) {
  const router = useRouter()
  const [f, setF] = useState({
    name: initial.name, description: initial.description ?? '', phone: initial.phone ?? '', address: initial.address ?? '',
    currency: initial.currency ?? 'PKR', taxRate: initial.taxRate ?? 0, serviceCharge: initial.serviceCharge ?? 0,
    openingTime: initial.openingTime ?? '', closingTime: initial.closingTime ?? '', isAvailable: initial.isAvailable ?? true,
  })
  const [saving, setSaving] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetConfirmation, setResetConfirmation] = useState('')
  const [resetPassword, setResetPassword] = useState('')
  const [resetting, setResetting] = useState(false)
  const resetInFlight = useRef(false)
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }))

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api('/api/admin/settings', 'PUT', f)
      toast({ title: 'Settings saved' })
      router.refresh()
    } catch (err) {
      toast({ title: 'Could not save', description: (err as Error).message, variant: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const closeReset = () => {
    if (resetting) return
    setResetOpen(false)
    setResetConfirmation('')
    setResetPassword('')
  }

  const resetData = async (e: React.FormEvent) => {
    e.preventDefault()
    if (resetInFlight.current || resetConfirmation !== 'RESET' || !resetPassword) return

    resetInFlight.current = true
    setResetting(true)
    try {
      await api('/api/admin/settings/reset-data', 'POST', {
        confirmation: resetConfirmation,
        password: resetPassword,
      })
      toast({ title: 'Restaurant data reset', description: 'Operational records have been permanently deleted.' })
      setResetOpen(false)
      setResetConfirmation('')
      setResetPassword('')
      router.refresh()
    } catch (err) {
      toast({ title: 'Could not reset data', description: (err as Error).message, variant: 'error' })
    } finally {
      resetInFlight.current = false
      setResetting(false)
    }
  }

  return (
    <>
      <div className="space-y-6 max-w-2xl">
        <form onSubmit={save} className="space-y-6">
          <Card className="p-5 space-y-4">
            <h2 className="font-semibold text-ink">Restaurant</h2>
            <Input label="Name" value={f.name} required minLength={2} disabled={!canEdit} onChange={(e) => set('name', e.target.value)} />
            <Input label="Description" value={f.description} disabled={!canEdit} onChange={(e) => set('description', e.target.value)} />
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Phone" value={f.phone} disabled={!canEdit} onChange={(e) => set('phone', e.target.value)} />
              <Input label="Currency" value={f.currency} disabled={!canEdit} onChange={(e) => set('currency', e.target.value.toUpperCase())} maxLength={3} />
            </div>
            <Input label="Address" value={f.address} disabled={!canEdit} onChange={(e) => set('address', e.target.value)} />
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Opening time" type="time" value={f.openingTime} disabled={!canEdit} onChange={(e) => set('openingTime', e.target.value)} />
              <Input label="Closing time" type="time" value={f.closingTime} disabled={!canEdit} onChange={(e) => set('closingTime', e.target.value)} />
            </div>
          </Card>

          <Card className="p-5 space-y-4">
            <h2 className="font-semibold text-ink">Charges</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Tax (%)" type="number" min={0} max={100} step="0.1" value={f.taxRate} disabled={!canEdit} onChange={(e) => set('taxRate', Number(e.target.value))} />
              <Input label="Service charge (%)" type="number" min={0} max={100} step="0.1" value={f.serviceCharge} disabled={!canEdit} onChange={(e) => set('serviceCharge', Number(e.target.value))} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={f.isAvailable} disabled={!canEdit} onChange={(e) => set('isAvailable', e.target.checked)} className="w-4 h-4 accent-primary" />
              Accepting orders (untick to pause ordering)
            </label>
          </Card>

          {canEdit ? <Button type="submit" loading={saving}>Save settings</Button> : <p className="text-sm text-gray-500">Only owners and managers can change settings.</p>}
        </form>

        <Card className="border-red-200 p-5 space-y-4">
          <div>
            <h2 className="font-semibold text-ink">Reset Restaurant Data</h2>
            <p className="mt-1 text-sm text-gray-600">
              Permanently clear this restaurant&apos;s operational records and start with an empty order history.
            </p>
          </div>
          <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-800" role="note">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>This action permanently deletes operational records. Restaurant settings, staff accounts, menu, categories, tables, QR codes, branding, and uploaded assets will be preserved.</p>
          </div>
          {canEdit ? (
            <Button
              variant="danger"
              className="bg-red-600 text-white border-red-600 hover:bg-red-700"
              onClick={() => setResetOpen(true)}
            >
              <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
              Reset All Data
            </Button>
          ) : (
            <p className="text-sm text-gray-500">Only owners and managers can reset restaurant data.</p>
          )}
        </Card>
      </div>

      {resetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onKeyDown={(e) => {
            if (e.key === 'Escape') closeReset()
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-dialog-title"
            aria-describedby="reset-dialog-description"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="reset-dialog-title" className="text-lg font-semibold text-ink">Reset Restaurant Data?</h2>
                <p id="reset-dialog-description" className="mt-1 text-sm text-gray-600">
                  This is permanent and cannot be undone. The following records for this restaurant will be deleted:
                </p>
              </div>
            </div>

            <ul className="my-4 list-disc space-y-1 pl-14 text-sm text-gray-700">
              <li>All orders, including their items and status history</li>
              <li>All customer records</li>
              <li>All payment records and stored transaction details</li>
              <li>All waiter requests</li>
            </ul>

            <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
              Restaurant information and settings, admin accounts, menu items, categories, tables, QR configurations, and uploaded assets will not be changed.
            </p>

            <form onSubmit={resetData} className="space-y-4">
              <Input
                label="Type RESET to continue"
                value={resetConfirmation}
                onChange={(e) => setResetConfirmation(e.target.value)}
                autoComplete="off"
                autoFocus
                required
                disabled={resetting}
              />
              <Input
                label="Your admin password"
                type="password"
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                autoComplete="current-password"
                required
                disabled={resetting}
              />
              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="secondary" onClick={closeReset} disabled={resetting}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  className="bg-red-600 text-white border-red-600 hover:bg-red-700"
                  loading={resetting}
                  disabled={resetConfirmation !== 'RESET' || !resetPassword}
                >
                  Confirm Reset
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  )
}
