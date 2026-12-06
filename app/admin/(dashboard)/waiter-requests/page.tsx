import type { Metadata } from 'next'
import AutoRefresh from '@/components/admin/AutoRefresh'
import PageHeader from '@/components/admin/PageHeader'
import WaiterRequestButton from '@/components/admin/WaiterRequestButton'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { requireAdminPage } from '@/lib/auth'
import { listWaiterRequests } from '@/lib/services/waiter'
import { formatTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Waiter requests' }

const LABEL: Record<string, string> = { call_waiter: 'Waiter called', water: 'Water please', assistance: 'Needs help' }

export default async function WaiterRequestsPage() {
  const { restaurantId } = await requireAdminPage()
  const requests = await listWaiterRequests(restaurantId)
  return (
    <>
      <AutoRefresh seconds={10} />
      <PageHeader title="Waiter requests" description="Refreshes automatically every 10 seconds" />
      <div className="space-y-3">
        {requests.length === 0 && <Card className="p-10 text-center text-gray-500">No requests yet.</Card>}
        {requests.map((r) => (
          <Card key={r._id.toString()} className="p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-brand-purple/10 text-brand-purple font-bold flex items-center justify-center shrink-0">{String(r.tableNumber)}</div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-ink">{LABEL[r.type] ?? r.type}</p>
              <p className="text-xs text-gray-400">Table {String(r.tableNumber)} · {formatTime(r.createdAt)}{r.note ? ` · ${r.note}` : ''}</p>
            </div>
            {r.status === 'pending' ? <WaiterRequestButton id={r._id.toString()} /> : <Badge variant="success">Done</Badge>}
          </Card>
        ))}
      </div>
    </>
  )
}
