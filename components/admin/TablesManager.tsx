'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import Modal from './Modal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/client-api'
import { toast } from '@/hooks/use-toast'

type TableRow = { _id: string; tableNumber: string | number; name?: string; capacity?: number; status: string; isActive: boolean }
const EMPTY = { tableNumber: '', name: '', capacity: 4, status: 'active', isActive: true }
const VARIANT: Record<string, 'success' | 'warning' | 'outline'> = { active: 'success', maintenance: 'warning', inactive: 'outline' }

export default function TablesManager({ tables }: { tables: TableRow[] }) {
  const router = useRouter()
  const [editing, setEditing] = useState<TableRow | 'new' | null>(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  const openForm = (t: TableRow | 'new') => {
    setForm(t === 'new' ? EMPTY : { tableNumber: String(t.tableNumber), name: t.name ?? '', capacity: t.capacity ?? 4, status: t.status, isActive: t.isActive })
    setEditing(t)
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const body = { ...form, isActive: form.status === 'active' }
      if (editing === 'new') await api('/api/admin/tables', 'POST', body)
      else if (editing) await api(`/api/admin/tables/${editing._id}`, 'PUT', body)
      toast({ title: 'Table saved' })
      setEditing(null)
      router.refresh()
    } catch (err) {
      toast({ title: 'Could not save', description: (err as Error).message, variant: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const remove = async (t: TableRow) => {
    if (!confirm(`Delete table ${t.tableNumber}? Its printed QR code will stop working.`)) return
    try {
      await api(`/api/admin/tables/${t._id}`, 'DELETE')
      router.refresh()
    } catch (err) {
      toast({ title: 'Could not delete', description: (err as Error).message, variant: 'error' })
    }
  }

  return (
    <>
      <div className="flex justify-end"><Button onClick={() => openForm('new')}><Plus className="w-4 h-4 mr-1" /> Add table</Button></div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500"><tr>{['Table', 'Name', 'Seats', 'Status', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-gray-100">
              {tables.map((t) => (
                <tr key={t._id}>
                  <td className="px-4 py-3 font-semibold text-ink">{t.tableNumber}</td>
                  <td className="px-4 py-3 text-gray-600">{t.name || '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{t.capacity}</td>
                  <td className="px-4 py-3"><Badge variant={VARIANT[t.status] ?? 'outline'} className="capitalize">{t.status}</Badge></td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button aria-label="Edit" onClick={() => openForm(t)} className="p-2 text-gray-400 hover:text-brand-purple"><Pencil className="w-4 h-4" /></button>
                    <button aria-label="Delete" onClick={() => remove(t)} className="p-2 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
              {tables.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-500">No tables yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      {editing && (
        <Modal title={editing === 'new' ? 'New table' : 'Edit table'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-4">
            <Input label="Table number" value={form.tableNumber} required onChange={(e) => setForm({ ...form, tableNumber: e.target.value })} />
            <Input label="Name (optional)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Seats" type="number" min={1} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} />
            <div>
              <label className="label" htmlFor="table-status">Status</label>
              <select id="table-status" className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option><option value="maintenance">Maintenance</option><option value="inactive">Inactive</option>
              </select>
              <p className="text-xs text-gray-400 mt-1">Only active tables can place orders.</p>
            </div>
            <Button type="submit" loading={saving} className="w-full">Save</Button>
          </form>
        </Modal>
      )}
    </>
  )
}
