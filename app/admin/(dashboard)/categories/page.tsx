import type { Metadata } from 'next'
import CategoriesManager from '@/components/admin/CategoriesManager'
import PageHeader from '@/components/admin/PageHeader'
import { requireAdminPage } from '@/lib/auth'
import { listCategories } from '@/lib/services/menu'
import { serialize } from '@/lib/serialize'

export const metadata: Metadata = { title: 'Categories' }

export default async function CategoriesPage() {
  const { restaurantId } = await requireAdminPage()
  return (
    <>
      <PageHeader title="Categories" description="Group your menu items" />
      <CategoriesManager categories={serialize(await listCategories(restaurantId))} />
    </>
  )
}
