'use client'

export function LoadingScreen({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="portal-loading">
      <div className="portal-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

export function ErrorScreen({ message }: { message: string }) {
  return (
    <div className="portal-loading">
      <p className="portal-error">{message}</p>
      <a href="/dashboard" className="btn-primary" style={{ maxWidth: 220, textDecoration: 'none', textAlign: 'center' }}>
        Back to Dashboard
      </a>
    </div>
  )
}
