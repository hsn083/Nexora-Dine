import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import AccountSecurity from '@/components/admin/AccountSecurity'
import PageHeader from '@/components/admin/PageHeader'
import SettingsForm from '@/components/admin/SettingsForm'
import { connectToDatabase } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth'
import { Admin } from '@/lib/models/Admin'
import { getRestaurantById } from '@/lib/services/restaurant'
import { serialize } from '@/lib/serialize'
import { formatDate, formatTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Settings' }

export default async function SettingsPage() {
  const session = await requireAdminPage()
  await connectToDatabase()
  const [restaurant, admin] = await Promise.all([
    getRestaurantById(session.restaurantId),
    Admin.findOne({ _id: session.userId, restaurant: session.restaurantId })
      .select('email isActive passwordChangedAt')
      .lean(),
  ])
  if (!restaurant || !admin) notFound()

  return (
    <>
      <PageHeader title="Settings" description="Restaurant details, tax and ordering" />
      <AccountSecurity
        email={admin.email}
        isActive={admin.isActive}
        passwordChangedAt={admin.passwordChangedAt ? `${formatDate(admin.passwordChangedAt)} ${formatTime(admin.passwordChangedAt)}` : undefined}
      />
      <SettingsForm initial={serialize(restaurant)} canEdit={session.role !== 'staff'} />
    </>
  )
}
