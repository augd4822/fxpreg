import { Hono } from 'hono'
import type { Bindings } from './lib/types'
import { registerRoute } from './routes/register'
import { verifyOtpRoute } from './routes/verify-otp'
import { resendOtpRoute } from './routes/resend-otp'
import { loginRoute } from './routes/login'
import { sessionRoute } from './routes/session'
import { dashboardRoute } from './routes/dashboard'
import { kycRoute } from './routes/kyc'
import { uploadRoute } from './routes/upload'
import { clearSessionCookie } from './lib/auth'

// The whole backend lives under /api. The frontend is a static Next.js export
// served directly by Cloudflare Pages; this Hono app only answers JSON/API
// requests and the logout redirect.
export const app = new Hono<{ Bindings: Bindings }>().basePath('/api')

// API responses are never cached — they carry per-user, security-sensitive data.
app.use('*', async (c, next) => {
  await next()
  c.res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate')
  c.res.headers.set('Pragma', 'no-cache')
  c.res.headers.set('X-Content-Type-Options', 'nosniff')
  c.res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
})

// ── Auth ──────────────────────────────────────────────────────────────────────
app.route('/register', registerRoute)
app.route('/login', loginRoute)
app.route('/verify-otp', verifyOtpRoute)
app.route('/resend-otp', resendOtpRoute)
app.route('/session', sessionRoute)

// ── Portal data ────────────────────────────────────────────────────────────────
app.route('/dashboard', dashboardRoute)
app.route('/kyc', kycRoute)
app.route('/upload', uploadRoute)

// ── Logout ──────────────────────────────────────────────────────────────────────
app.get('/logout', (c) =>
  new Response(null, {
    status: 302,
    headers: {
      Location: '/login?loggedout=1',
      'Set-Cookie': clearSessionCookie(),
    },
  })
)

app.notFound((c) => c.json({ error: 'Not found' }, 404))

export default app
