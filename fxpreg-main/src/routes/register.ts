import { Hono } from 'hono'
import type { Bindings } from '../lib/types'
import { hashPassword, generateOtp } from '../lib/crypto'
import { sendOtpEmail } from '../lib/brevo'

export const registerRoute = new Hono<{ Bindings: Bindings }>()

// POST /api/register — returns JSON
registerRoute.post('/', async (c) => {
  let body: Record<string, unknown>
  try { body = await c.req.json() } catch { return c.json({ error: 'Invalid request.' }, 400) }

  const name    = ((body.name     as string) ?? '').trim()
  const email   = ((body.email    as string) ?? '').trim().toLowerCase()
  const mobile  = ((body.mobile   as string) ?? '').trim()
  const password = (body.password as string) ?? ''

  // ── Validation ──────────────────────────────────────────────────────────────

  if (!name || !email || !mobile || !password) {
    return c.json({ error: 'All fields are required.' }, 400)
  }

  if (name.length < 3 || name.length > 100) {
    return c.json({ error: 'Name must be between 3 and 100 characters.' }, 400)
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: 'Please enter a valid email address.' }, 400)
  }

  if (password.length < 8) {
    return c.json({ error: 'Password must be at least 8 characters.' }, 400)
  }

  // ── Check duplicates ─────────────────────────────────────────────────────────

  const db = c.env.DB

  const existing = await db
    .prepare('SELECT id FROM users WHERE email = ?1 OR mobile = ?2 LIMIT 1')
    .bind(email, mobile)
    .first<{ id: string }>()

  if (existing) {
    return c.json({ error: 'Account already exists with provided details.' }, 409)
  }

  // ── Hash password ─────────────────────────────────────────────────────────────

  const passwordHash = await hashPassword(password)

  // ── Insert user ───────────────────────────────────────────────────────────────

  await db
    .prepare(
      `INSERT INTO users (name, email, mobile, password)
       VALUES (?1, ?2, ?3, ?4)`
    )
    .bind(name, email, mobile, passwordHash)
    .run()

  // ── Generate & store OTP ─────────────────────────────────────────────────────

  const otp = generateOtp()
  await c.env.KV_SESSIONS.put(`otp:${email}`, otp, { expirationTtl: 600 })

  // ── Send OTP via Brevo ────────────────────────────────────────────────────────

  const sent = await sendOtpEmail(
    {
      apiKey: c.env.BREVO_API_KEY,
      fromEmail: c.env.BREVO_FROM_EMAIL,
      fromName: c.env.BREVO_FROM_NAME,
    },
    email,
    name,
    otp
  )

  if (!sent) {
    return c.json({
      success: true,
      redirect: `/verify-otp?email=${encodeURIComponent(email)}`,
      warning: 'Account created but we could not send the OTP email. Please request a resend.',
    })
  }

  // ── Redirect to OTP verification ─────────────────────────────────────────────

  return c.json({ success: true, redirect: `/verify-otp?email=${encodeURIComponent(email)}` })
})
