'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { visibleSteps, type AccountType } from '@/src/lib/kyc'
import { Icon, StepIcon } from './icons'

function initialsOf(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

export function PortalShell({
  title,
  userName,
  userEmail,
  active,
  accountType,
  children,
}: {
  title: string
  userName: string
  userEmail: string
  active: string
  accountType: AccountType | null
  children: ReactNode
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const initials = initialsOf(userName)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setSidebarOpen(false)
        setMenuOpen(false)
      }
    }
    function onClick() {
      setMenuOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onClick)
    }
  }, [])

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [sidebarOpen])

  const steps = visibleSteps(accountType)

  return (
    <>
      <div className={`overlay${sidebarOpen ? ' show' : ''}`} onClick={() => setSidebarOpen(false)} />

      <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
        <a href="/dashboard" className="sidebar-brand">
          <div className="sidebar-brand-icon">💳</div>
          <div className="sidebar-brand-text">
            <span className="sidebar-brand-name">FinxaPay Global</span>
            <span className="sidebar-brand-tag">Payments. Simplified.</span>
          </div>
        </a>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Main Menu</div>
          <a href="/dashboard" className={`nav-item${active === 'dashboard' ? ' active' : ''}`}>
            <span className="nav-icon">
              <Icon.dashboard />
            </span>
            <span className="nav-label">Dashboard</span>
          </a>
          {steps.map((s) => {
            const IconEl = StepIcon[s.key]
            return (
              <a key={s.key} href={s.path} className={`nav-item${active === s.key ? ' active' : ''}`}>
                <span className="nav-icon">
                  <IconEl />
                </span>
                <span className="nav-label">{s.label}</span>
              </a>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">{initials}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{userName}</div>
              <div className="sidebar-user-email">{userEmail}</div>
            </div>
          </div>
        </div>
      </aside>

      <header className="topbar">
        <button
          className="hamburger"
          aria-label="Open menu"
          aria-expanded={sidebarOpen}
          onClick={(e) => {
            e.stopPropagation()
            setSidebarOpen((s) => !s)
          }}
        >
          <Icon.menu />
        </button>
        <span className="topbar-title">{title}</span>
        <div className="topbar-user">
          <button
            className="topbar-user-btn"
            aria-expanded={menuOpen}
            onClick={(e) => {
              e.stopPropagation()
              setMenuOpen((s) => !s)
            }}
          >
            <div className="topbar-avatar">{initials}</div>
            <span className="topbar-name">{userName}</span>
            <Icon.caret className="topbar-caret" />
          </button>
          <div className={`topbar-dropdown${menuOpen ? ' open' : ''}`}>
            <a href="/dashboard" className="dropdown-item">
              Dashboard
            </a>
            <a href="/api/logout" className="dropdown-item dropdown-item-danger">
              Sign Out
            </a>
          </div>
        </div>
      </header>

      <main className="main">
        <div className="main-content">{children}</div>
      </main>
    </>
  )
}
