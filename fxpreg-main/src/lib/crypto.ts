import type { JWTPayload } from './types'

export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder()
  const salt = crypto.getRandomValues(new Uint8Array(16))

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  )

  const hashArray = Array.from(new Uint8Array(derivedBits))
  const saltArray = Array.from(salt)
  const combined = [...saltArray, ...hashArray]
  return btoa(String.fromCharCode(...combined))
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const encoder = new TextEncoder()
  const combined = Uint8Array.from(atob(stored), (c) => c.charCodeAt(0))
  const salt = combined.slice(0, 16)
  const storedHash = combined.slice(16)

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  )

  const newHash = new Uint8Array(derivedBits)
  return timingSafeEqual(newHash, storedHash)
}

// Constant-time comparison to avoid leaking hash bytes via response timing.
function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i]
  }
  return diff === 0
}

export function generateOtp(): string {
  const digits = crypto.getRandomValues(new Uint8Array(6))
  return Array.from(digits)
    .map((b) => b % 10)
    .join('')
}

// ── JWT helpers ───────────────────────────────────────────────────────────────
function base64urlEncode(data: string): string {
  return btoa(data).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

function base64urlDecode(data: string): string {
  return atob(data.replace(/-/g, '+').replace(/_/g, '/'))
}

export async function createJWT(
  payload: Omit<JWTPayload, 'iat' | 'exp'>,
  secret: string,
  expiresInDays = 7
): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const full: JWTPayload = { ...payload, iat: now, exp: now + expiresInDays * 86400 }
  const header = base64urlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body   = base64urlEncode(JSON.stringify(full))
  const enc    = new TextEncoder()
  const key    = await crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  )
  const sig    = await crypto.subtle.sign('HMAC', key, enc.encode(`${header}.${body}`))
  const sigB64 = base64urlEncode(String.fromCharCode(...new Uint8Array(sig)))
  return `${header}.${body}.${sigB64}`
}

export async function verifyJWT(
  token: string,
  secret: string
): Promise<JWTPayload | null> {
  try {
    const [header, body, signature] = token.split('.')
    if (!header || !body || !signature) return null
    const enc  = new TextEncoder()
    const key  = await crypto.subtle.importKey(
      'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']
    )
    const sigBytes = Uint8Array.from(base64urlDecode(signature), c => c.charCodeAt(0))
    const valid    = await crypto.subtle.verify(
      'HMAC', key, sigBytes, enc.encode(`${header}.${body}`)
    )
    if (!valid) return null
    const p: JWTPayload = JSON.parse(base64urlDecode(body))
    if (p.exp < Math.floor(Date.now() / 1000)) return null   // expired
    return p
  } catch {
    return null
  }
}
