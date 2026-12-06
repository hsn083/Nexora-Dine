import type { Metadata } from 'next'
import MenuManager from '@/components/admin/MenuManager'
import PageHeader from '@/components/admin/PageHeader'
import { requireAdminPage } from '@/lib/auth'
import { listCategories, listMenuItems } from '@/lib/services/menu'
import { getRestaurantById } from '@/lib/services/restaurant'
import { serialize } from '@/lib/serialize'

export const metadata: Metadata = { title: 'Menu' }

export default async function AdminMenuPage() {
  const { restaurantId } = await requireAdminPage()
  const [items, categories, restaurant] = await Promise.all([listMenuItems(restaurantId), listCategories(restaurantId), getRestaurantById(restaurantId)])
  return (
    <>
      <PageHeader title="Menu" description="Items customers can order" />
      <MenuManager items={serialize(items)} categories={serialize(categories)} currency={restaurant?.currency || 'PKR'} />
    </>
  )
}
