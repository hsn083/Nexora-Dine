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
import { slugify } from '@/lib/utils'

type Category = { _id: string; name: string; slug: string; description?: string; displayOrder: number; isActive: boolean }
const EMPTY = { name: '', slug: '', description: '', displayOrder: 0, isActive: true }

export default function CategoriesManager({ categories }: { categories: Category[] }) {
  const router = useRouter()
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  const openForm = (c: Category | 'new') => {
    setForm(c === 'new' ? EMPTY : { name: c.name, slug: c.slug, description: c.description ?? '', displayOrder: c.displayOrder, isActive: c.isActive })
    setEditing(c)
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const body = { ...form, slug: form.slug || slugify(form.name) }
      if (editing === 'new') await api('/api/admin/categories', 'POST', body)
      else if (editing) await api(`/api/admin/categories/${editing._id}`, 'PUT', body)
      toast({ title: 'Category saved' })
      setEditing(null)
      router.refresh()
    } catch (err) {
      toast({ title: 'Could not save', description: (err as Error).message, variant: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const remove = async (c: Category) => {
    if (!confirm(`Delete category "${c.name}"?`)) return
    try {
      await api(`/api/admin/categories/${c._id}`, 'DELETE')
      toast({ title: 'Category deleted' })
      router.refresh()
    } catch (err) {
      toast({ title: 'Could not delete', description: (err as Error).message, variant: 'error' })
    }
  }

  return (
    <>
      <div className="flex justify-end"><Button onClick={() => openForm('new')}><Plus className="w-4 h-4 mr-1" /> Add category</Button></div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500"><tr>{['Order', 'Name', 'Slug', 'Status', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-gray-100">
              {categories.map((c) => (
                <tr key={c._id}>
                  <td className="px-4 py-3 text-gray-500">{c.displayOrder}</td>
                  <td className="px-4 py-3 font-medium text-ink">{c.name}{c.description && <p className="text-xs text-gray-400 font-normal">{c.description}</p>}</td>
                  <td className="px-4 py-3 text-gray-500">{c.slug}</td>
                  <td className="px-4 py-3"><Badge variant={c.isActive ? 'success' : 'outline'}>{c.isActive ? 'Active' : 'Hidden'}</Badge></td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button aria-label="Edit" onClick={() => openForm(c)} className="p-2 text-gray-400 hover:text-brand-purple"><Pencil className="w-4 h-4" /></button>
                    <button aria-label="Delete" onClick={() => remove(c)} className="p-2 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
              {categories.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-500">No categories yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      {editing && (
        <Modal title={editing === 'new' ? 'New category' : 'Edit category'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-4">
            <Input label="Name" value={form.name} required minLength={2} onChange={(e) => setForm({ ...form, name: e.target.value, slug: editing === 'new' ? slugify(e.target.value) : form.slug })} />
            <Input label="Slug" value={form.slug} required minLength={2} onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })} />
            <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <Input label="Display order" type="number" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="w-4 h-4 accent-primary" /> Visible on the customer menu</label>
            <Button type="submit" loading={saving} className="w-full">Save</Button>
          </form>
        </Modal>
      )}
    </>
  )
}
