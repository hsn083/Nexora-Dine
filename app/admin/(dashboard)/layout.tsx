import { redirect } from 'next/navigation'
import AdminShell from '@/components/admin/AdminShell'
import { connectToDatabase } from '@/lib/db'
import { Admin } from '@/lib/models/Admin'
import { requireAdminPage } from '@/lib/auth'
import { getRestaurantById } from '@/lib/services/restaurant'

// Everything under /admin depends on the logged-in user.
export const dynamic = 'force-dynamic'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdminPage()
  await connectToDatabase()
  const [admin, restaurant] = await Promise.all([
    Admin.findById(session.userId).select('name email role isActive').lean(),
    getRestaurantById(session.restaurantId),
  ])
  // Account removed/disabled after the token was issued -> force a fresh login.
  if (!admin || !admin.isActive) redirect('/admin/login')

  return (
    <AdminShell restaurantName={restaurant?.name ?? 'Nexora Dine'} admin={{ name: admin.name, email: admin.email, role: admin.role }}>
      {children}
    </AdminShell>
  )
}
