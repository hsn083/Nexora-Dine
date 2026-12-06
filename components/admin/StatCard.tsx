import { Card } from '@/components/ui/card'

interface StatCardProps {
  title: string
  value: React.ReactNode
  subtitle?: string
  icon: React.ReactNode
}

export default function StatCard({ title, value, subtitle, icon }: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-ink truncate">{value}</p>
          {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
        </div>
        <div className="w-10 h-10 shrink-0 rounded-xl bg-brand-purple/10 flex items-center justify-center text-brand-purple">{icon}</div>
      </div>
    </Card>
  )
}
