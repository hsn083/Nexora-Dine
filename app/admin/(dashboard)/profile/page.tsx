import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import PageHeader from '@/components/admin/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { connectToDatabase } from '@/lib/db'
import { Admin } from '@/lib/models/Admin'
import { requireAdminPage } from '@/lib/auth'
import { formatDate, formatTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Profile' }

export default async function ProfilePage() {
  const session = await requireAdminPage()
  await connectToDatabase()
  const admin = await Admin.findById(session.userId).select('-password').lean()
  if (!admin) notFound()
  return (
    <>
      <PageHeader title="Profile" />
      <Card className="p-6 max-w-lg space-y-4">
        <div><p className="text-xs text-gray-400">Name</p><p className="font-medium text-ink">{admin.name}</p></div>
        <div><p className="text-xs text-gray-400">Email</p><p className="font-medium text-ink">{admin.email}</p></div>
        <div><p className="text-xs text-gray-400">Role</p><Badge className="capitalize">{admin.role}</Badge></div>
        {admin.lastLoginAt && <div><p className="text-xs text-gray-400">Last login</p><p className="text-sm text-ink">{formatDate(admin.lastLoginAt)} {formatTime(admin.lastLoginAt)}</p></div>}
      </Card>
    </>
  )
}
