import { NextResponse } from 'next/server'
import { promises as fs } from 'fs'
import path from 'path'
import { createHash } from 'node:crypto'
import { adminContext, badRequest, handleError, unauthorized } from '@/lib/api'

const MAX_BYTES = 5 * 1024 * 1024
const EXT_BY_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

async function uploadToCloudinary(file: File, name: string) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET

  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      { error: 'Image uploads require CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in production' },
      { status: 503 },
    )
  }

  const timestamp = Math.floor(Date.now() / 1000).toString()
  const folder = 'menu'
  const publicId = name.replace(/\.[^.]+$/, '')
  const signature = createHash('sha1')
    .update(`folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`)
    .digest('hex')
  const data = new FormData()
  data.append('file', new Blob([await file.arrayBuffer()], { type: file.type }), name)
  data.append('api_key', apiKey)
  data.append('timestamp', timestamp)
  data.append('folder', folder)
  data.append('public_id', publicId)
  data.append('signature', signature)

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: data,
  })
  const result = await response.json() as { secure_url?: string; error?: { message?: string } }

  if (!response.ok || !result.secure_url) {
    console.error('Cloudinary image upload failed:', result.error?.message || response.statusText)
    return NextResponse.json({ error: 'Image storage service could not save the upload' }, { status: 502 })
  }

  return NextResponse.json({ url: result.secure_url })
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

    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

    if (process.env.VERCEL === '1' || process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_API_SECRET) {
      return uploadToCloudinary(file, name)
    }

    const uploadDir = path.join(process.cwd(), process.env.UPLOAD_DIR || 'public/uploads')
    await fs.mkdir(uploadDir, { recursive: true })
    await fs.writeFile(path.join(uploadDir, name), Buffer.from(await file.arrayBuffer()))

    return NextResponse.json({ url: `${process.env.NEXT_PUBLIC_UPLOAD_BASE_URL || '/uploads'}/${name}` })
  } catch (err) {
    return handleError(err)
  }
}
