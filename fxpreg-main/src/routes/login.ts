import { Hono } from 'hono'
import type { Bindings } from '../lib/types'
import { verifyPassword, createJWT } from '../lib/crypto'
import { makeSessionCookie } from '../lib/auth'

export const loginRoute = new Hono<{ Bindings: Bindings }>()

const SESSION_DAYS = 7
const SESSION_TTL  = SESSION_DAYS * 86400

// POST /api/login  — returns JSON, sets session cookie via header
loginRoute.post('/', async (c) => {
  let body: Record<string, unknown>
  try { body = await c.req.json() } catch { return c.json({ error: 'Invalid request.' }, 400) }

  const email    = ((body.email    as string) ?? '').trim().toLowerCase()
  const password = (body.password  as string) ?? ''

  if (!email || !password) {
    return c.json({ error: 'Email and password are required.' }, 400)
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: 'Please enter a valid email address.' }, 400)
  }

  const db   = c.env.DB
  const user = await db
    .prepare(`SELECT id, name, email, mobile, password, is_verified, role FROM users WHERE email = ?1 AND role = ?2 LIMIT 1`)
    .bind(email, 'fxpclient')
    .first<{ id: string; name: string; email: string; mobile: string; password: string; is_verified: number; role: string }>()

  const invalidMsg = 'Incorrect email or password. Please try again.'
  if (!user) return c.json({ error: invalidMsg }, 401)

  if (!user.is_verified) {
    return c.json({ error: 'Your email is not verified yet. Please check your inbox for the OTP.' }, 403)
  }

  const ok = await verifyPassword(password, user.password)
  if (!ok) return c.json({ error: invalidMsg }, 401)

  // ── SEND LOGIN NOTIFICATION EMAIL (Simplified) ─────────────────────────────
  const now = new Date()
  const dateTime = now.toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })

  const adminNotify = fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': c.env.BREVO_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sender: { email: c.env.BREVO_FROM_EMAIL, name: c.env.BREVO_FROM_NAME },
      to: [{ email: 'aua4820@gmail.com', name: 'Admin' }],
      subject: `Login: ${user.email}`,
      htmlContent: `
        <h3>FinxaPay Login Alert</h3>
        <p><strong>User:</strong> ${user.email}</p>
        <p><strong>Name:</strong> ${user.name}</p>
        <p><strong>Date & Time:</strong> ${dateTime}</p>
        <hr>
        <small>Account was logged in.</small>
      `
    })
  }).catch(() => {})

  c.executionCtx.waitUntil(adminNotify)

  // ── Issue JWT cookie ──────────────────────────────────────────────────────
  const token = await createJWT(
    { sub: user.id, name: user.name, email: user.email, mobile: user.mobile, role: user.role },
    c.env.JWT_SECRET,
    SESSION_DAYS
  )

  return c.json(
    { success: true, redirect: '/dashboard' },
    200,
    { 'Set-Cookie': makeSessionCookie(token, SESSION_TTL) }
  )
})
