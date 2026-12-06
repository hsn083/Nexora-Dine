import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/db'
import { Admin } from '@/lib/models/Admin'
import { adminContext, notFound, unauthorized } from '@/lib/api'

export async function GET() {
  const ctx = await adminContext()
  if (!ctx) return unauthorized()
  await connectToDatabase()
  const admin = await Admin.findById(ctx.adminId).select('-password').lean()
  if (!admin) return notFound()
  return NextResponse.json({
    admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role, restaurantId: admin.restaurant.toString() },
  })
}
