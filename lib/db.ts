import dns from 'node:dns'
import mongoose from 'mongoose'

/**
 * Some ISP / router DNS servers cannot answer the SRV + TXT lookups that a
 * `mongodb+srv://` string needs (error: "queryTxt ETIMEOUT"). Node then waits ~70s and fails.
 * We point Node's resolver at public DNS instead. Override with MONGODB_DNS_SERVERS in .env.local
 * (comma separated), or set it to "system" to keep your own DNS.
 */
const dnsServers = (process.env.MONGODB_DNS_SERVERS ?? '8.8.8.8,1.1.1.1').trim()
if (dnsServers && dnsServers !== 'system') {
  try {
    dns.setServers(dnsServers.split(',').map((s) => s.trim()).filter(Boolean))
    dns.setDefaultResultOrder('ipv4first')
  } catch (err) {
    console.warn('Could not set DNS servers:', err)
  }
}

/**
 * Global mongoose connection cache: stops hot-reload in dev from opening
 * a new connection on every change.
 */
declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: {
    conn: typeof mongoose | null
    promise: Promise<typeof mongoose> | null
  }
}

const cached = (globalThis.mongooseCache ??= { conn: null, promise: null })

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cached.conn) return cached.conn

  const uri = process.env.MONGODB_URI
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env.local and fill it in.')
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      dbName: process.env.MONGODB_DB || 'nexora_dine',
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    })
  }

  try {
    cached.conn = await cached.promise
  } catch (err) {
    cached.promise = null // allow retry on next request
    throw err
  }
  return cached.conn
}

export default connectToDatabase