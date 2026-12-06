import { NextResponse } from 'next/server'
import { promises as fs } from 'fs'
import path from 'path'
import { adminContext, badRequest, handleError, unauthorized } from '@/lib/api'

const MAX_BYTES = 5 * 1024 * 1024
const EXT_BY_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

export async function POST(request: Request) {
  try {
    const ctx = await adminContext()
    if (!ctx) return unauthorized()

    const file = (await request.formData()).get('file')
    if (!(file instanceof File)) return badRequest('No file provided')
    const ext = EXT_BY_MIME[file.type]
    if (!ext) return badRequest('Only PNG, JPG, WEBP or GIF images are allowed')
    if (file.size > MAX_BYTES) return badRequest('Image must be 5 MB or smaller')

    const uploadDir = path.join(process.cwd(), process.env.UPLOAD_DIR || 'public/uploads')
    await fs.mkdir(uploadDir, { recursive: true })
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    await fs.writeFile(path.join(uploadDir, name), Buffer.from(await file.arrayBuffer()))

    return NextResponse.json({ url: `${process.env.NEXT_PUBLIC_UPLOAD_BASE_URL || '/uploads'}/${name}` })
  } catch (err) {
    return handleError(err)
  }
}
