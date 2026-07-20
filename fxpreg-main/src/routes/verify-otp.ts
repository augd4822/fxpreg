import { Hono } from 'hono'
import type { Bindings } from '../lib/types'
import { createJWT }       from '../lib/crypto'
import { makeSessionCookie } from '../lib/auth'

export const verifyOtpRoute = new Hono<{ Bindings: Bindings }>()

const SESSION_DAYS = 7
const SESSION_TTL  = SESSION_DAYS * 86400

// Cap wrong attempts so a 6-digit code can't be brute-forced within its TTL.
const MAX_OTP_ATTEMPTS = 5

// POST /api/verify-otp — returns JSON
verifyOtpRoute.post('/', async (c) => {
  let body: Record<string, unknown>
  try { body = await c.req.json() } catch { return c.json({ error: 'Invalid request.' }, 400) }

  const email = ((body.email as string) ?? '').trim().toLowerCase()
  const otp   = ((body.otp   as string) ?? '').trim()

  if (!email || otp.length !== 6) {
    return c.json({ error: 'Invalid request. Please try again.' }, 400)
  }

  const savedOtp = await c.env.KV_SESSIONS.get(`otp:${email}`)

  if (!savedOtp) {
    return c.json({ error: 'Invalid OTP. Please request a new one.' }, 400)
  }

  const attemptsKey = `otp_attempts:${email}`
  const attempts = parseInt((await c.env.KV_SESSIONS.get(attemptsKey)) ?? '0', 10) || 0
  if (attempts >= MAX_OTP_ATTEMPTS) {
    await c.env.KV_SESSIONS.delete(`otp:${email}`)
    await c.env.KV_SESSIONS.delete(attemptsKey)
    return c.json({ error: 'Too many incorrect attempts. Please request a new code.' }, 429)
  }

  if (savedOtp !== otp) {
    // Track failures against the code's remaining lifetime.
    await c.env.KV_SESSIONS.put(attemptsKey, String(attempts + 1), { expirationTtl: 600 })
    return c.json({ error: 'Incorrect code. Please check your email and try again.' }, 400)
  }

  await c.env.DB
    .prepare('UPDATE users SET is_verified = 1 WHERE email = ?1')
    .bind(email)
    .run()

  await Promise.all([
    c.env.KV_SESSIONS.delete(`otp:${email}`),
    c.env.KV_SESSIONS.delete(attemptsKey),
  ])

  const user = await c.env.DB
    .prepare('SELECT id, name, email, mobile, role FROM users WHERE email = ?1 AND role = ?2 LIMIT 1')
    .bind(email, 'fxpclient')
    .first<{ id: string; name: string; email: string; mobile: string; role: string }>()

  if (!user) return c.json({ error: 'Account not found.' }, 404)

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
