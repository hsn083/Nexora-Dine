'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/client-api'
import { toast } from '@/hooks/use-toast'

export default function WaiterRequestButton({ id }: { id: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  return (
    <Button size="sm" variant="secondary" loading={busy} onClick={async () => {
      setBusy(true)
      try {
        await api('/api/admin/waiter-requests', 'PATCH', { id })
        router.refresh()
      } catch (e) {
        toast({ title: 'Could not update', description: (e as Error).message, variant: 'error' })
      } finally {
        setBusy(false)
      }
    }}>
      <Check className="w-4 h-4 mr-1" /> Done
    </Button>
  )
}
