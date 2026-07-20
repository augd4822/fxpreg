import type { Context } from 'hono'
import { getCookie } from 'hono/cookie'
import type { Bindings } from './types'
import { verifyJWT } from './crypto'

export interface SessionUser {
  userId: string
  name: string
  email: string
  mobile: string
  role: string
  createdAt: string
}

const SESSION_COOKIE_NAME = '__Host-session-fxpclient'
const EXPECTED_ROLE = 'fxpclient'

export async function getSession(
  c: Context<{ Bindings: Bindings }>
): Promise<SessionUser | null> {
  const token = getCookie(c, SESSION_COOKIE_NAME)
  if (!token) return null

  try {
    const payload = await verifyJWT(token, c.env.JWT_SECRET)
    if (!payload) return null
    
    // ✅ Added: Check if token expired
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      return null
    }
    
    return {
      userId:    payload.sub,
      name:      payload.name,
      email:     payload.email,
      mobile:    payload.mobile,
      role:      payload.role,
      createdAt: new Date(payload.iat * 1000).toISOString(),
    }
  } catch {
    return null
  }
}

export async function requireAuth(
  c: Context<{ Bindings: Bindings }>,
  skipDbCheck = false
): Promise<SessionUser | null> {
  const user = await getSession(c)
  if (!user) return null
  if (skipDbCheck) return user

  const exists = await c.env.DB
    .prepare('SELECT id FROM users WHERE id = ?1 AND is_verified = "1" AND role = ?2 LIMIT 1')
    .bind(user.userId, EXPECTED_ROLE)
    .first<{ id: string }>()

  return exists ? user : null
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0; Secure`
}

export function makeSessionCookie(token: string, maxAgeSec: number): string {
  return [
    `${SESSION_COOKIE_NAME}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAgeSec}`,
    'Secure',
  ].join('; ')
}
