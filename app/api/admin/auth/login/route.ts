import { NextResponse } from 'next/server'
import { z } from 'zod'
import { connectToDatabase } from '@/lib/db'
import { Admin } from '@/lib/models/Admin'
import { signAdminToken } from '@/lib/jwt'
import { setAdminCookie } from '@/lib/auth'
import { handleError } from '@/lib/api'

const schema = z.object({ email: z.string().email(), password: z.string().min(1) })

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) return NextResponse.json({ error: 'Invalid credentials' }, { status: 400 })

    await connectToDatabase()
    const admin = await Admin.findOne({ email: parsed.data.email.toLowerCase() })
    if (!admin || !admin.isActive || !(await admin.comparePassword(parsed.data.password))) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    admin.lastLoginAt = new Date()
    await admin.save()

    const token = await signAdminToken({
      userId: admin._id.toString(),
      email: admin.email,
      role: admin.role,
      restaurantId: admin.restaurant.toString(),
      authVersion: admin.authVersion ?? 0,
    })
    await setAdminCookie(token)

    return NextResponse.json({
      success: true,
      admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
    })
  } catch (err) {
    return handleError(err)
  }
}
