import { buildNavItems } from '../lib/nav'
import { dashboardLayout } from './dashboard-layout'
import { esc } from '../lib/utils'

interface DashboardHomeOptions {
  userName: string
  userEmail: string
  profileComplete: boolean
  totalApplications: number
  lastStatus: string | null
}

export function dashboardHomeTemplate(opts: DashboardHomeOptions): string {
  const { userName, userEmail, profileComplete, totalApplications, lastStatus } = opts
  const incomplete = !profileComplete


  const hour = new Date().getHours()
  const greeting =
    hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening'

  const incompletePrompt = incomplete
    ? `<div class="alert alert-warning" style="margin-bottom:20px;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
          <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
        <div>
          <strong>Your profile is incomplete.</strong> Complete profile and family information before applying for available programs.
          <a href="/family-info" style="color:inherit;font-weight:700;margin-left:6px;">Complete Profile</a>
        </div>
      </div>`
    : ''

  const statsHtml = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon stat-icon-green">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
        </div>
        <div class="stat-body">
          <div class="stat-value">${incomplete ? 'Incomplete' : 'Complete'}</div>
          <div class="stat-label">Profile Status</div>
        </div>
        <span class="badge ${incomplete ? 'badge-gold' : 'badge-green'}">${incomplete ? 'Pending' : '✓ Done'}</span>
      </div>

      <div class="stat-card">
        <div class="stat-icon stat-icon-blue">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
        </div>
        <div class="stat-body">
          <div class="stat-value">${totalApplications}</div>
          <div class="stat-label">Booked Appointments</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon stat-icon-gold">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
        </div>
        <div class="stat-body">
          <div class="stat-value">${lastStatus ?? '—'}</div>
          <div class="stat-label">Last Appointment Status</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon stat-icon-green">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <path d="M3 9h18M9 21V9"/>
          </svg>
        </div>
        <div class="stat-body">
          <div class="stat-value">PKR 0</div>
          <div class="stat-label">Total Paid</div>
        </div>
      </div>
    </div>`

  const quickActions = `
    <div class="card" style="margin-top:4px;">
      <div class="card-header">
        <div class="card-header-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="16"/>
            <line x1="8" y1="12" x2="16" y2="12"/>
          </svg>
        </div>
        <div class="card-header-text">
          <h3>Quick Actions</h3>
          <p>Get started with the most common tasks</p>
        </div>
      </div>
      <div class="quick-actions-grid">
        <a href="/family-info" class="quick-action-btn ${incomplete ? 'quick-action-highlight' : ''}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
          <span>${profileComplete ? 'Update Profile Information' : 'Complete Profile Information'}</span>
          ${incomplete ? '<span class="quick-badge">Required</span>' : ''}
        </a>
        <a href="/appointment-booking" class="quick-action-btn ${incomplete ? 'quick-action-disabled' : ''}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="12" y1="18" x2="12" y2="12"/>
            <line x1="9" y1="15" x2="15" y2="15"/>
          </svg>
          <span>Book An Appointment</span>
        </a>
        <a href="/my-appointments" class="quick-action-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
          </svg>
          <span>My Appointments</span>
        </a>
        <a href="/documents" class="quick-action-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/>
            <polyline points="13 2 13 9 20 9"/>
          </svg>
          <span>My Documents</span>
        </a>
        <a href="/download-pdf" class="quick-action-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <path d="M12 12v6"/>
            <polyline points="9 15 12 18 15 15"/>
          </svg>
          <span>Download Family Data (PDF)</span>
        </a>
      </div>
    </div>`

  const content = `
    <div class="page-header">
      <h1>${greeting}, ${esc(userName.split(' ')[0])} 👋</h1>
      <p>Welcome to FinxaPay. Manage your accounts, payments and services from here.</p>
    </div>

    ${incompletePrompt}
    ${statsHtml}
    ${quickActions}
    `;

  return dashboardLayout({
    title: 'Dashboard',
    userName,
    userEmail,
    navItems: buildNavItems('dashboard'),
    content,
  })
}
