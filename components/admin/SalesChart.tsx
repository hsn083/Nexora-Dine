'use client'

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export default function SalesChart({ data }: { data: { date: string; revenue: number; orders: number }[] }) {
  if (data.length === 0) return <p className="text-center text-gray-500 py-16">No paid orders in this period yet.</p>
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d: string) => d.slice(5)} />
          <YAxis tick={{ fontSize: 11 }} width={50} />
          <Tooltip formatter={(v: number, name: string) => [v.toLocaleString(), name === 'revenue' ? 'Revenue' : 'Orders']} />
          <Bar dataKey="revenue" fill="#2563EB" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
