import { Hono } from 'hono'
import type { Bindings } from './lib/types'
import { familyInfoRoute, addMemberRoute } from './routes/profile'
import { documentsRoute } from './routes/documents'
import { registerRoute }  from './routes/register'
import { verifyOtpRoute } from './routes/verify-otp'
import { resendOtpRoute } from './routes/resend-otp'
import { loginRoute }     from './routes/login'
import { dashboardRoute } from './routes/dashboard'
import { clearSessionCookie } from './lib/auth'
import { uploadRoute } from './routes/upload'
import { kycRoute } from './routes/kyc'

const app = new Hono<{ Bindings: Bindings }>()

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self'",
  "form-action 'self' https:",
  'upgrade-insecure-requests',
].join('; ')

app.use('*', async (c, next) => {
  await next()

  const path = new URL(c.req.url).pathname
  const isStaticAsset = /\.(css|js|png|jpg|jpeg|gif|svg|ico|woff2?)$/i.test(path)

  if (isStaticAsset) {
    c.res.headers.set('Cache-Control', 'public, max-age=31536000, immutable')
    c.res.headers.set('Vary', 'Accept-Encoding')
    c.res.headers.delete('Pragma')
    c.res.headers.delete('Expires')
    return
  }

  c.res.headers.set('Content-Security-Policy', CONTENT_SECURITY_POLICY)
  c.res.headers.set('X-Frame-Options', 'DENY')
  c.res.headers.set('X-Content-Type-Options', 'nosniff')
  c.res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  c.res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)')
  c.res.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload')
  c.res.headers.set('Cross-Origin-Opener-Policy', 'same-origin')
  c.res.headers.set('X-Permitted-Cross-Domain-Policies', 'none')

  // Never cache authenticated or sensitive auth pages / API responses.
  const isSensitive = /^\/(api\/(login|register|verify-otp|resend-otp)|kyc|dashboard|family-info|add-member|documents|my-appointments|profile|bank-accounts|banking\/cards|banking-request|settings|support|finxapay|logout)/.test(path)
  if (isSensitive) {
    c.res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate')
    c.res.headers.set('Pragma', 'no-cache')
  }
})

// ── Public JSON APIs (consumed by the static /login and /register pages) ──────
app.route('/api/register', registerRoute)
app.route('/api/login',    loginRoute)
app.route('/api/verify-otp', verifyOtpRoute)
app.route('/api/resend-otp', resendOtpRoute)

// ── Protected routes ──────────────────────────────────────────────────────────
app.route('/dashboard',          dashboardRoute)
app.route('/kyc',                kycRoute)
app.route('/upload',             uploadRoute)
app.route('/family-info',        familyInfoRoute)
app.route('/add-member',         addMemberRoute)
app.route('/documents',          documentsRoute)

// ── Logout ────────────────────────────────────────────────────────────────────
app.get('/logout', (c) => {
  return new Response(null, {
    status: 302,
    headers: {
      Location:     '/login?loggedout=1',
      'Set-Cookie': clearSessionCookie(),
    },
  })
})

// ── 404 ───────────────────────────────────────────────────────────────────────
app.notFound((c) =>
  c.html(
    `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>404 — FinxaPay</title>
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600&display=swap" rel="stylesheet"/>
    <style>
      *{box-sizing:border-box;margin:0;padding:0}
      body{font-family:'DM Sans',sans-serif;display:flex;align-items:center;
        justify-content:center;min-height:100vh;background:#f1f5f9;}
      .box{text-align:center;padding:48px 32px;}
      .code{font-size:80px;font-weight:700;color:#dbeafe;line-height:1;}
      h1{font-size:22px;color:#0f2c5c;margin:12px 0 8px;}
      p{color:#64748b;font-size:14px;margin-bottom:24px;}
      a{display:inline-block;padding:10px 24px;background:#0f2c5c;color:#fff;
        border-radius:8px;font-size:13px;font-weight:600;text-decoration:none;}
      a:hover{background:#1e40af;}
    </style>
    </head><body><div class="box">
      <div class="code">404</div>
      <h1>Page Not Found</h1>
      <p>The page you are looking for does not exist.</p>
      <a href="/">← Go Home</a>
    </div></body></html>`,
    404
  )
)

export default app
