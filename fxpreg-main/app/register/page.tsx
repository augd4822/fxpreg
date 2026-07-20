'use client'

import { useState } from 'react'

interface RegisterResponse {
  error?: string
  redirect?: string
  warning?: string
}

function passwordScore(v: string): number {
  let score = 0
  if (v.length >= 8) score++
  if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++
  if (/[0-9]/.test(v)) score++
  if (/[^A-Za-z0-9]/.test(v)) score++
  return score
}

const PW_LEVELS = [
  { w: '25%', c: '#dc2626' },
  { w: '50%', c: '#f59e0b' },
  { w: '75%', c: '#2563eb' },
  { w: '100%', c: '#16a34a' },
]

export default function RegisterPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [mobile, setMobile] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const score = passwordScore(password)
  const level = password ? PW_LEVELS[Math.max(0, score - 1)] : null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, mobile, password }),
      })
      const data = await res.json().catch(() => ({})) as RegisterResponse
      if (!res.ok) {
        setError(data.error ?? 'Something went wrong. Please try again.')
        setLoading(false)
        return
      }
      window.location.href = data.redirect ?? `/verify-otp?email=${encodeURIComponent(email)}`
    } catch {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="page">
      {/* Left Brand Panel */}
      <div className="panel-left">
        <div className="brand">
          <a href="/" className="brand-logo">
            <div className="brand-icon">💳</div>
            <span className="brand-name">FinxaPay — Payments. Simplified.</span>
          </a>
        </div>

        <div className="hero">
          <div className="hero-tag">Payment Gateway &amp; USD Account Infrastructure</div>
          <h1 className="hero-title">
            Accept Payments<br />Anywhere.<span> Get Paid Everywhere.</span>
          </h1>
          <p className="hero-subtitle">
            Open USD-denominated accounts, accept online payments, and move money globally with a
            single fintech platform — built for freelancers and businesses.
          </p>
          <div className="stats">
            <div className="stat-item">
              <div className="stat-number">150+</div>
              <div className="stat-label">Countries Supported</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">USD</div>
              <div className="stat-label">Virtual Bank Accounts</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">99.9%</div>
              <div className="stat-label">Uptime</div>
            </div>
          </div>

          <div className="trust">
            <span className="trust-item">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              Bank-grade security
            </span>
            <span className="trust-item">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              Email OTP verification
            </span>
          </div>
        </div>

        <div className="panel-footer">© {new Date().getFullYear()} FinxaPay. All rights reserved.</div>
      </div>

      {/* Right Form Panel */}
      <div className="panel-right">
        <div className="form-card">
          <div className="form-header">
            <h2>Create Account</h2>
            <p>Open your FinxaPay account in a couple of minutes.</p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="name">Full Name</label>
              <div className="field-wrap">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                <input
                  type="text" id="name" name="name" placeholder="Muhammad Ali"
                  value={name} onChange={(e) => setName(e.target.value)}
                  autoComplete="name" required maxLength={100}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="email">Email Address</label>
              <div className="field-wrap">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                <input
                  type="email" id="email" name="email" placeholder="you@example.com"
                  value={email} onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email" required maxLength={150}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="mobile">Mobile Number</label>
              <div className="field-wrap">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
                <input
                  type="tel" id="mobile" name="mobile" placeholder="01234567890"
                  value={mobile} onChange={(e) => setMobile(e.target.value)}
                  autoComplete="tel" required maxLength={14} inputMode="tel"
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="field-wrap">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <input
                  type={showPw ? 'text' : 'password'} id="password" name="password"
                  placeholder="Min. 8 characters"
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password" required minLength={8} maxLength={100} data-pw="true"
                />
                <button
                  type="button" className="toggle-pw" aria-label="Show/hide password"
                  onClick={() => setShowPw((s) => !s)}
                >
                  {!showPw ? (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  )}
                </button>
              </div>
              <div className="pw-meter" aria-hidden="true">
                <span style={{ width: level?.w ?? '0', background: level?.c }} />
              </div>
              <div className="pw-hint">Use 8+ characters with a mix of letters, numbers &amp; symbols.</div>
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <div className="divider"><span>Already registered?</span></div>
          <div className="login-link">
            <a href="/login">Sign in to your account</a>
          </div>

          <div className="secured-note">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            Your data is encrypted in transit and at rest
          </div>
        </div>
      </div>
    </div>
  )
}
