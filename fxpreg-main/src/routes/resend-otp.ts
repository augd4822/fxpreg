import { Hono } from 'hono'
import type { Bindings } from '../lib/types'
import { generateOtp } from '../lib/crypto'
import { sendOtpEmail } from '../lib/brevo'

export const resendOtpRoute = new Hono<{ Bindings: Bindings }>()

// POST /api/resend-otp — returns JSON
resendOtpRoute.post('/', async (c) => {
  let body: Record<string, unknown>
  try { body = await c.req.json() } catch { return c.json({ error: 'Invalid request.' }, 400) }

  const email = ((body.email as string) ?? '').trim().toLowerCase()
  if (!email) return c.json({ error: 'Email is required.' }, 400)

  const user = await c.env.DB
    .prepare('SELECT name FROM users WHERE email = ?1 LIMIT 1')
    .bind(email)
    .first<{ name: string }>()

  if (!user) return c.json({ error: 'Account not found.' }, 404)

  const tsKey = `otp_ts:${email}`
  const lastSent = await c.env.KV_SESSIONS.get(tsKey)
  if (lastSent) {
    const elapsed = Date.now() - parseInt(lastSent)
    if (elapsed < 60_000) {
      const wait = Math.ceil((60_000 - elapsed) / 1000)
      return c.json({ error: `Please wait ${wait} seconds before requesting a new code.`, wait }, 429)
    }
  }

  const otp = generateOtp()

  await Promise.all([
    c.env.KV_SESSIONS.put(`otp:${email}`, otp, { expirationTtl: 600 }),
    c.env.KV_SESSIONS.put(tsKey, String(Date.now()), { expirationTtl: 120 }),
  ])

  await sendOtpEmail(
    {
      apiKey:    c.env.BREVO_API_KEY,
      fromEmail: c.env.BREVO_FROM_EMAIL,
      fromName:  c.env.BREVO_FROM_NAME,
    },
    email,
    user.name,
    otp
  )

  return c.json({ success: true })
})
