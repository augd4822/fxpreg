'use client'

import { useEffect } from 'react'

export default function Home() {
  useEffect(() => {
    ;(async () => {
      try {
        const res = await fetch('/api/session', { credentials: 'include', cache: 'no-store' })
        window.location.replace(res.ok ? '/dashboard' : '/login')
      } catch {
        window.location.replace('/login')
      }
    })()
  }, [])

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 18,
        background: '#0a1628',
        color: '#cbd5e1',
        fontFamily: "'DM Sans', system-ui, sans-serif",
      }}
    >
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: '50%',
          border: '3px solid rgba(203,213,225,0.25)',
          borderTopColor: '#d4af37',
          animation: 'fxp-spin 0.8s linear infinite',
        }}
      />
      <span style={{ letterSpacing: '0.02em' }}>Loading FinxaPay…</span>
      <style>{'@keyframes fxp-spin{to{transform:rotate(360deg)}}'}</style>
    </div>
  )
}
