import type { Metadata } from 'next'
import PageHeader from '@/components/admin/PageHeader'
import TablesManager from '@/components/admin/TablesManager'
import { requireAdminPage } from '@/lib/auth'
import { listTables } from '@/lib/services/tables'
import { serialize } from '@/lib/serialize'

export const metadata: Metadata = { title: 'Tables' }

export default async function TablesPage() {
  const { restaurantId } = await requireAdminPage()
  return (
    <>
      <PageHeader title="Tables" description="Each table gets its own QR code" />
      <TablesManager tables={serialize(await listTables(restaurantId))} />
    </>
  )
}
