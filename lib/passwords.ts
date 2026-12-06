import bcrypt from 'bcryptjs'

const SALT_ROUNDS = 12

export function isValidAdminPassword(password: string): boolean {
  return password.length >= 8 && password.length <= 72 && Buffer.byteLength(password, 'utf8') <= 72
}

export function hashAdminPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS)
}

export function compareAdminPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}
