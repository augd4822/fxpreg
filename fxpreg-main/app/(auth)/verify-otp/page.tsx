'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'

interface VerifyOtpResponse {
  error?: string
  redirect?: string
}

interface ResendOtpResponse {
  error?: string
  wait?: number
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!local || !domain) return email
  const visible = local.slice(0, 2)
  const masked = '*'.repeat(Math.max(1, local.length - 2))
  return `${visible}${masked}@${domain}`
}

function VerifyOtpForm() {
  const searchParams = useSearchParams()
  const email = searchParams.get('email') ?? ''

  const [digits, setDigits]     = useState(['', '', '', '', '', ''])
  const [error, setError]       = useState<string | null>(null)
  const [loading, setLoading]   = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [resendMsg, setResendMsg] = useState<string | null>(null)
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (!email) window.location.href = '/register'
  }, [email])

  useEffect(() => {
    inputRefs.current[0]?.focus()
  }, [])

  useEffect(() => {
    if (resendCooldown <= 0) return
    const t = setTimeout(() => setResendCooldown((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [resendCooldown])

  function handleDigitChange(idx: number, value: string) {
    const clean = value.replace(/[^0-9]/g, '').slice(-1)
    const next = [...digits]
    next[idx] = clean
    setDigits(next)
    if (clean && idx < 5) inputRefs.current[idx + 1]?.focus()
  }

  function handleKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      const next = [...digits]
      next[idx - 1] = ''
      setDigits(next)
      inputRefs.current[idx - 1]?.focus()
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6)
    const next = [...digits]
    pasted.split('').forEach((ch, i) => { next[i] = ch })
    setDigits(next)
    inputRefs.current[Math.min(pasted.length, 5)]?.focus()
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const otp = digits.join('')
    if (otp.length < 6) return

    setLoading(true)
    try {
      const res = await fetch('/api/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, otp }),
      })
      const data = await res.json().catch(() => ({})) as VerifyOtpResponse
      if (!res.ok) {
        setError(data.error ?? 'Verification failed. Please try again.')
        setLoading(false)
        return
      }
      window.location.href = data.redirect ?? '/dashboard'
    } catch {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  async function handleResend() {
    if (resendCooldown > 0) return
    setResendMsg(null)
    setError(null)
    try {
      const res = await fetch('/api/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json().catch(() => ({})) as ResendOtpResponse
      if (!res.ok) {
        setError(data.error ?? 'Could not resend code.')
        if (data.wait) setResendCooldown(data.wait)
        return
      }
      setResendMsg('A new code has been sent to your email.')
      setResendCooldown(60)
    } catch {
      setError('Something went wrong. Please try again.')
    }
  }

  const otpValid = digits.join('').length === 6

  return (
    <div className="page">
      <div className="panel-left">
        <div className="brand">
          <a href="/" className="brand-logo">
            <div className="brand-icon">💳</div>
            <span className="brand-name">FinxaPay</span>
          </a>
        </div>

        <div className="hero">
          <div className="hero-tag">One step away</div>
          <h1 className="hero-title">
            Verify your <span>identity</span> to<br />secure your account.
          </h1>
          <p className="hero-subtitle">
            We sent a 6-digit verification code to your email address.
            Enter it to confirm your registration and access FinxaPay.
          </p>
          <div className="trust">
            <span className="trust-item">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              Two-factor verification
            </span>
            <span className="trust-item">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              Codes expire in 10 min
            </span>
          </div>
        </div>

        <div className="panel-footer">© {new Date().getFullYear()} FinxaPay &nbsp;·&nbsp; Secure Banking &amp; Payment Services</div>
      </div>

      <div className="panel-right">
        <div className="form-card">
          <div className="otp-icon">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
            </svg>
          </div>

          <div className="form-header">
            <h2>Check your email</h2>
            <p>We sent a 6-digit code to <strong>{maskEmail(email)}</strong>. It expires in 10 minutes.</p>
          </div>

          {resendMsg && (
            <div className="alert alert-success" role="alert">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              <span>{resendMsg}</span>
            </div>
          )}
          {error && (
            <div className="alert alert-error" role="alert">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="otp-hint">Enter 6-digit verification code</div>

            <div className="otp-inputs" role="group" aria-label="Verification code">
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => { inputRefs.current[i] = el }}
                  type="text"
                  className="otp-digit"
                  maxLength={1}
                  inputMode="numeric"
                  pattern="[0-9]"
                  autoComplete={i === 0 ? 'one-time-code' : undefined}
                  value={d}
                  onChange={(e) => handleDigitChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  onPaste={handlePaste}
                />
              ))}
            </div>

            <button type="submit" className="btn-primary" disabled={!otpValid || loading}>
              {loading ? 'Verifying…' : 'Verify & Continue'}
            </button>
          </form>

          <div className="otp-resend">
            Didn't receive the code?{' '}
            {resendCooldown > 0 ? (
              <span>Resend in {resendCooldown}s</span>
            ) : (
              <a onClick={handleResend}>Resend code</a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={null}>
      <VerifyOtpForm />
    </Suspense>
  )
}
