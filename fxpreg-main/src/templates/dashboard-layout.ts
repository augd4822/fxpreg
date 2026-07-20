import { esc } from '../lib/utils'
export interface DashboardNavItem {
  href: string
  label: string
  icon: string
  badge?: string
  badgeColor?: string
  active?: boolean
}

export interface DashboardLayoutOptions {
  title: string
  userName: string
  userEmail: string
  userAvatar?: string
  navItems?: DashboardNavItem[]
  content: string
}

export function dashboardLayout(opts: DashboardLayoutOptions): string {
  const { title, userName, userEmail, content } = opts
  const navItems = opts.navItems ?? []

  const initials = userName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')

  const navHtml = navItems
    .map((item) => {
      const badgeHtml = item.badge
        ? `<span class="nav-badge nav-badge-${item.badgeColor ?? 'red'}">${item.badge}</span>`
        : ''
      return `
        <a href="${item.href}" class="nav-item${item.active ? ' active' : ''}">
          <span class="nav-icon">${item.icon}</span>
          <span class="nav-label">${item.label}</span>
          ${badgeHtml}
        </a>`
    })
    .join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" href="/favicon.ico" type="image/x-icon" />
  <style>
html,body{background:#f9fafb}
  </style>
  <title>${title} — FinxaPay</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@400;500;600&display=swap" />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@400;500;600&display=swap" media="print" onload="this.media='all'" />
  <noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@400;500;600&display=swap" /></noscript>
  <link rel="stylesheet" href="/css/dashboard-layout.css">
</head>
<body>

  <div class="overlay" id="overlay"></div>

  <aside class="sidebar" id="sidebar">
    <a href="/dashboard" class="sidebar-brand">
      <div class="sidebar-brand-icon">💳</div>
      <div class="sidebar-brand-text">
        <span class="sidebar-brand-name">FinxaPay Global</span>
        <span class="sidebar-brand-tag">Payments. Simplified.</span>
      </div>
    </a>

    <nav class="sidebar-nav">
      <div class="nav-section-label">Main Menu</div>
      ${navHtml}
    </nav>

    <div class="sidebar-footer">
      <div class="sidebar-user">
        <div class="sidebar-avatar">${initials}</div>
        <div class="sidebar-user-info">
          <div class="sidebar-user-name">${esc(userName)}</div>
          <div class="sidebar-user-email">${esc(userEmail)}</div>
        </div>
      </div>
    </div>
  </aside>

  <header class="topbar" id="topbar">
    <button class="hamburger" id="hamburger-btn" aria-label="Open menu" aria-expanded="false">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="3" y1="6" x2="21" y2="6"/>
        <line x1="3" y1="12" x2="21" y2="12"/>
        <line x1="3" y1="18" x2="21" y2="18"/>
      </svg>
    </button>
    <span class="topbar-title">${title}</span>
    <div class="topbar-user" id="topbar-user">
      <a href="/notifications" class="topbar-bell" id="notif-bell-btn" aria-label="Notifications">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>
      </a>
      <button class="topbar-user-btn" id="user-menu-btn" aria-expanded="false">
        <div class="topbar-avatar">${initials}</div>
        <span class="topbar-name">${esc(userName)}</span>
        <svg class="topbar-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>
      <div class="topbar-dropdown" id="user-dropdown">
        <a href="/settings" class="dropdown-item">Settings</a>
        <a href="/family-info" class="dropdown-item">My Profile</a>
        <a href="/support" class="dropdown-item">Support Center</a>
        <a href="/logout" class="dropdown-item dropdown-item-danger">Sign Out</a>
      </div>
    </div>
  </header>

  <main class="main">
    <div class="main-content">
      ${content}
    </div>
  </main>

  <script>
    ;(function () {
      var sidebar    = document.getElementById('sidebar')
      var overlay    = document.getElementById('overlay')
      var hamburger  = document.getElementById('hamburger-btn')
      var isOpen     = false

      function openSidebar() {
        isOpen = true
        sidebar.classList.add('open')
        overlay.classList.add('show')
        hamburger.setAttribute('aria-expanded', 'true')
        document.body.style.overflow = 'hidden'
      }

      function closeSidebar() {
        isOpen = false
        sidebar.classList.remove('open')
        overlay.classList.remove('show')
        hamburger.setAttribute('aria-expanded', 'false')
        document.body.style.overflow = ''
      }

      hamburger.addEventListener('click', function (e) {
        e.stopPropagation()
        isOpen ? closeSidebar() : openSidebar()
      })

      overlay.addEventListener('click', closeSidebar)

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && isOpen) closeSidebar()
      })
    })()

    ;(function () {
      var btn  = document.getElementById('user-menu-btn')
      var menu = document.getElementById('user-dropdown')
      if (!btn || !menu) return

      function close() {
        menu.classList.remove('open')
        btn.setAttribute('aria-expanded', 'false')
      }

      btn.addEventListener('click', function (e) {
        e.stopPropagation()
        var open = menu.classList.toggle('open')
        btn.setAttribute('aria-expanded', open ? 'true' : 'false')
      })

      document.addEventListener('click', close)
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close() })
    })()
  </script>
</body>
</html>`
}
