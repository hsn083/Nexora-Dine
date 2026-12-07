'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Pencil, Plus, Trash2, Utensils } from 'lucide-react'
import Modal from './Modal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/client-api'
import { toast } from '@/hooks/use-toast'
import { formatCurrency, slugify } from '@/lib/utils'
import { getMenuStartingPrice, getVariationPrice } from '@/lib/menu-pricing'

type Item = {
  _id: string; category: string; name: string; slug: string; description?: string; price: number; imageUrl?: string
  isAvailable: boolean; isFeatured: boolean; isVegetarian: boolean; labels: string[]; displayOrder: number
  variations: { name: string; price?: number; priceAdjustment?: number }[]; addOns: { name: string; price: number }[]
}
type Cat = { _id: string; name: string }

const EMPTY = {
  name: '', slug: '', categoryId: '', price: 0, description: '', imageUrl: '', displayOrder: 0,
  isAvailable: true, isFeatured: false, isVegetarian: false, labels: '', variations: '', addOns: '',
}

/** "Half: -400" per line  ->  [{ name: 'Half', value: -400 }] */
const parseLines = (text: string) =>
  text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [name, num] = l.split(':')
    return { name: name.trim(), value: Number(num) || 0 }
  })
const toLines = (rows: { name: string; v: number }[]) => rows.map((r) => `${r.name}: ${r.v}`).join('\n')

export default function MenuManager({ items, categories, currency }: { items: Item[]; categories: Cat[]; currency: string }) {
  const router = useRouter()
  const [editing, setEditing] = useState<Item | 'new' | null>(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const categoryNames = useMemo(() => new Map(categories.map((category) => [category._id, category.name])), [categories])
  const catName = (id: string) => categoryNames.get(id) ?? '—'
  const set = <K extends keyof typeof EMPTY>(k: K, v: (typeof EMPTY)[K]) => setForm((f) => ({ ...f, [k]: v }))

  const openForm = (it: Item | 'new') => {
    setForm(it === 'new'
      ? { ...EMPTY, categoryId: categories[0]?._id ?? '' }
      : {
          name: it.name, slug: it.slug, categoryId: it.category, price: it.price, description: it.description ?? '', imageUrl: it.imageUrl ?? '',
          displayOrder: it.displayOrder, isAvailable: it.isAvailable, isFeatured: it.isFeatured, isVegetarian: it.isVegetarian,
          labels: it.labels.join(', '),
          variations: toLines(it.variations.map((v) => ({ name: v.name, v: getVariationPrice(it.price, v) }))),
          addOns: toLines(it.addOns.map((a) => ({ name: a.name, v: a.price }))),
        })
    setEditing(it)
  }

  const upload = async (file: File) => {
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Upload failed')
      set('imageUrl', data.url)
    } catch (err) {
      toast({ title: 'Upload failed', description: (err as Error).message, variant: 'error' })
    } finally {
      setUploading(false)
    }
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const body = {
        name: form.name, slug: form.slug || slugify(form.name), categoryId: form.categoryId, price: form.price,
        description: form.description, imageUrl: form.imageUrl, displayOrder: form.displayOrder,
        isAvailable: form.isAvailable, isFeatured: form.isFeatured, isVegetarian: form.isVegetarian,
        labels: form.labels.split(',').map((l) => l.trim()).filter(Boolean),
        variations: parseLines(form.variations).map((r) => ({ name: r.name, price: r.value })),
        addOns: parseLines(form.addOns).map((r) => ({ name: r.name, price: Math.max(0, r.value) })),
      }
      if (editing === 'new') await api('/api/admin/menu', 'POST', body)
      else if (editing) await api(`/api/admin/menu/${editing._id}`, 'PUT', body)
      toast({ title: 'Menu item saved' })
      setEditing(null)
      router.refresh()
    } catch (err) {
      toast({ title: 'Could not save', description: (err as Error).message, variant: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const toggleAvailable = async (it: Item) => {
    try {
      await api(`/api/admin/menu/${it._id}`, 'PUT', { isAvailable: !it.isAvailable })
      router.refresh()
    } catch (err) {
      toast({ title: 'Could not update', description: (err as Error).message, variant: 'error' })
    }
  }

  const remove = async (it: Item) => {
    if (!confirm(`Delete "${it.name}"?`)) return
    try {
      await api(`/api/admin/menu/${it._id}`, 'DELETE')
      router.refresh()
    } catch (err) {
      toast({ title: 'Could not delete', description: (err as Error).message, variant: 'error' })
    }
  }

  return (
    <>
      <div className="flex justify-end">
        <Button onClick={() => openForm('new')} disabled={categories.length === 0}><Plus className="w-4 h-4 mr-1" /> Add item</Button>
      </div>
      {categories.length === 0 && <Card className="p-4 text-sm text-amber-800 bg-amber-50 border-amber-100">Create a category first, then add menu items.</Card>}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500"><tr>{['Item', 'Category', 'Price', 'Available', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((it) => (
                <tr key={it._id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative w-10 h-10 rounded-lg bg-brand-goldLight overflow-hidden flex items-center justify-center shrink-0">
                        {it.imageUrl ? <Image src={it.imageUrl} alt="" fill sizes="40px" className="object-cover" /> : <Utensils className="w-4 h-4 text-brand-gold" />}
                      </div>
                      <div><p className="font-medium text-ink">{it.name}</p><div className="flex gap-1 mt-0.5">{it.isFeatured && <Badge className="text-[10px]">Featured</Badge>}{it.isVegetarian && <Badge variant="success" className="text-[10px]">Veg</Badge>}</div></div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{catName(it.category)}</td>
                  <td className="px-4 py-3 font-medium whitespace-nowrap">{it.variations.length > 0 && 'From '}{formatCurrency(getMenuStartingPrice(it), currency)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleAvailable(it)} aria-label="Toggle availability" className={`relative w-10 h-6 rounded-full transition-colors ${it.isAvailable ? 'bg-brand-purple' : 'bg-gray-300'}`}>
                      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${it.isAvailable ? 'translate-x-4' : ''}`} />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button aria-label="Edit" onClick={() => openForm(it)} className="p-2 text-gray-400 hover:text-brand-purple"><Pencil className="w-4 h-4" /></button>
                    <button aria-label="Delete" onClick={() => remove(it)} className="p-2 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-500">No menu items yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      {editing && (
        <Modal title={editing === 'new' ? 'New menu item' : 'Edit menu item'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-4">
            <Input label="Name" value={form.name} required minLength={2} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value, slug: editing === 'new' ? slugify(e.target.value) : f.slug }))} />
            <Input label="Slug (used in the item's URL)" value={form.slug} required minLength={2} onChange={(e) => set('slug', slugify(e.target.value))} />
            <div>
              <label className="label" htmlFor="m-cat">Category</label>
              <select id="m-cat" className="input" required value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <Input label={`Base price (used if no sizes) (${currency})`} type="number" min={0} step="1" required value={form.price} onChange={(e) => set('price', Number(e.target.value))} />
            <div>
              <label className="label" htmlFor="m-desc">Description</label>
              <textarea id="m-desc" className="input min-h-[80px]" value={form.description} onChange={(e) => set('description', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="m-img">Image</label>
              <div className="flex items-center gap-3">
                {form.imageUrl && <Image src={form.imageUrl} alt="" width={56} height={56} className="rounded-lg object-cover" />}
                <input id="m-img" type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={uploading} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} className="text-sm" />
              </div>
              {uploading && <p className="text-xs text-gray-400 mt-1">Uploading…</p>}
            </div>
            <Input label="Labels (comma separated)" placeholder="Spicy, Signature" value={form.labels} onChange={(e) => set('labels', e.target.value)} />
            <div>
              <label className="label" htmlFor="m-var">Sizes and prices — one per line as “Size: price”</label>
              <textarea id="m-var" className="input min-h-[70px] font-mono text-sm" placeholder={'Small: 500\nMedium: 800\nLarge: 1100'} value={form.variations} onChange={(e) => set('variations', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="m-add">Add-ons — one per line as “Name: price”</label>
              <textarea id="m-add" className="input min-h-[70px] font-mono text-sm" placeholder={'Extra cheese: 60\nRaita: 100'} value={form.addOns} onChange={(e) => set('addOns', e.target.value)} />
            </div>
            <Input label="Display order" type="number" value={form.displayOrder} onChange={(e) => set('displayOrder', Number(e.target.value))} />
            <div className="flex flex-wrap gap-4 text-sm">
              {([['isAvailable', 'Available'], ['isFeatured', 'Featured'], ['isVegetarian', 'Vegetarian']] as const).map(([k, label]) => (
                <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={form[k]} onChange={(e) => set(k, e.target.checked)} className="w-4 h-4 accent-primary" />{label}</label>
              ))}
            </div>
            <Button type="submit" loading={saving} disabled={uploading} className="w-full">Save</Button>
          </form>
        </Modal>
      )}
    </>
  )
}
