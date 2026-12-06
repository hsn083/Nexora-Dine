'use client'

import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import MenuItemCard, { type CardItem } from './MenuItemCard'
import { cn } from '@/lib/utils'

type Group = { category: { _id: string; name: string }; items: CardItem[] }

/** Search box + category pills + 2-column grid. Filtering happens instantly on the phone. */
export default function MenuBrowser({ groups, currency, initialQuery = '' }: { groups: Group[]; currency: string; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery)
  const [active, setActive] = useState<string>('all')

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return groups
      .filter((g) => active === 'all' || g.category._id === active)
      .map((g) => ({ ...g, items: g.items.filter((i) => !q || i.name.toLowerCase().includes(q)) }))
      .filter((g) => g.items.length > 0)
  }, [groups, query, active])

  const pill = (on: boolean) =>
    cn('shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition', on ? 'bg-brand-purple text-white shadow-sm' : 'bg-white text-ink ring-1 ring-gray-200')

  return (
    <div className="space-y-4">
      <label className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-soft ring-1 ring-gray-100">
        <Search className="h-5 w-5 text-gray-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search for food..." className="w-full bg-transparent text-base outline-none placeholder:text-gray-400" />
      </label>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        <button onClick={() => setActive('all')} className={pill(active === 'all')}>All</button>
        {groups.map(({ category }) => (
          <button key={category._id} onClick={() => setActive(category._id)} className={pill(active === category._id)}>{category.name}</button>
        ))}
      </div>

      {visible.length === 0 && <p className="py-12 text-center text-sm text-gray-500">Nothing matches your search.</p>}

      {visible.map(({ category, items }) => (
        <section key={category._id} className="space-y-3">
          {(active === 'all' && groups.length > 1) && <h2 className="text-base font-bold text-ink">{category.name}</h2>}
          <div className="grid grid-cols-2 gap-3">
            {items.map((item) => <MenuItemCard key={item._id} item={item} currency={currency} />)}
          </div>
        </section>
      ))}
    </div>
  )
}
