import Link from 'next/link'

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 14,
        background: '#0a1628',
        color: '#e2e8f0',
        fontFamily: "'DM Sans', system-ui, sans-serif",
        textAlign: 'center',
        padding: 24,
      }}
    >
      <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 64, margin: 0, color: '#d4af37' }}>404</h1>
      <p style={{ margin: 0, color: '#94a3b8' }}>The page you&apos;re looking for could not be found.</p>
      <Link
        href="/dashboard"
        style={{
          marginTop: 8,
          padding: '10px 22px',
          borderRadius: 10,
          background: '#d4af37',
          color: '#0a1628',
          fontWeight: 600,
          textDecoration: 'none',
        }}
      >
        Back to Dashboard
      </Link>
    </div>
  )
}
