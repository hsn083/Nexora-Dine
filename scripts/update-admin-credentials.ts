import mongoose from 'mongoose'
import { z } from 'zod'
import { connectToDatabase } from '../lib/db'
import Admin from '../lib/models/Admin'
import { isValidAdminPassword } from '../lib/passwords'

const credentialsSchema = z.object({
  currentEmail: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  newEmail: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  newPassword: z.string().min(8).max(72).refine(isValidAdminPassword),
})

async function updateAdminCredentials() {
  const parsed = credentialsSchema.safeParse({
    currentEmail: process.env.ADMIN_UPDATE_CURRENT_EMAIL,
    newEmail: process.env.ADMIN_UPDATE_NEW_EMAIL,
    newPassword: process.env.ADMIN_UPDATE_NEW_PASSWORD,
  })

  if (!parsed.success) {
    throw new Error('Set valid ADMIN_UPDATE_CURRENT_EMAIL, ADMIN_UPDATE_NEW_EMAIL and ADMIN_UPDATE_NEW_PASSWORD values in .env.local.')
  }

  await connectToDatabase()

  const admin = await Admin.findOne({ email: parsed.data.currentEmail })
  if (!admin) throw new Error('No admin account matches ADMIN_UPDATE_CURRENT_EMAIL.')

  if (parsed.data.newEmail !== admin.email) {
    const existing = await Admin.exists({ email: parsed.data.newEmail, _id: { $ne: admin._id } })
    if (existing) throw new Error('ADMIN_UPDATE_NEW_EMAIL is already used by another account.')
  }

  admin.email = parsed.data.newEmail
  admin.password = parsed.data.newPassword
  admin.passwordChangedAt = new Date()
  admin.authVersion = (admin.authVersion ?? 0) + 1
  await admin.save()

  console.log('Admin credentials updated. Sign in using the new email and password.')
}

updateAdminCredentials()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Could not update admin credentials.')
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
