import { buildNavItems } from '../lib/nav'
import { dashboardLayout } from './dashboard-layout'
import { esc } from '../lib/utils'
import type { AccountType } from '../lib/kyc'

interface DashboardHomeOptions {
  userName: string
  userEmail: string
  accountType: AccountType | null
  kycStatus: string
  stepsTotal: number
  stepsDone: number
  nextStep: { path: string; label: string } | null
}

type Tone = 'green' | 'gold' | 'blue' | 'red'

const STATUS_META: Record<string, { label: string; tone: Tone }> = {
  draft:     { label: 'Draft',      tone: 'gold' },
  pending:   { label: 'In Review',  tone: 'blue' },
  approved:  { label: 'Approved',   tone: 'green' },
  needs_info:{ label: 'Needs Info', tone: 'red' },
}

const BADGE_TONE: Record<Tone, string> = {
  green: 'badge-green', gold: 'badge-gold', blue: 'badge-blue', red: 'badge-red',
}

const ALERT_TONE: Record<Tone, string> = {
  green: 'alert-success', gold: 'alert-warning', blue: 'alert-info', red: 'alert-error',
}

const ALERT_ICON: Record<Tone, string> = {
  green: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
  gold:  '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  blue:  '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  red:   '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
}

export function dashboardHomeTemplate(opts: DashboardHomeOptions): string {
  const { userName, userEmail, accountType, kycStatus, stepsTotal, stepsDone, nextStep } = opts

  const submitted = kycStatus !== 'draft'
  const complete = stepsTotal > 0 && stepsDone >= stepsTotal
  const status = STATUS_META[kycStatus] ?? STATUS_META.draft
  const pct = stepsTotal > 0 ? Math.round((stepsDone / stepsTotal) * 100) : 0
  const accountLabel = accountType === 'business' ? 'Business (KYB)' : accountType === 'individual' ? 'Individual (KYC)' : 'Not selected'

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening'

  // ── Notifications: the dashboard surfaces everything the user needs to know. ──
  interface Note { tone: Tone; title: string; body: string }
  const notes: Note[] = []
  if (kycStatus === 'approved') {
    notes.push({ tone: 'green', title: 'Verification approved', body: 'Your identity has been verified. Your FinxaPay account is active.' })
  } else if (kycStatus === 'pending') {
    notes.push({ tone: 'blue', title: 'Application under review', body: 'Your KYC/KYB submission is being reviewed by our compliance team. No further action is required right now.' })
  } else if (kycStatus === 'needs_info') {
    notes.push({ tone: 'red', title: 'Action required', body: 'Our compliance team needs additional information before your verification can continue. Please review your application.' })
  } else if (complete) {
    notes.push({ tone: 'gold', title: 'Ready to submit', body: 'All verification steps are complete. Review your details and submit your application for compliance review.' })
  } else if (accountType) {
    notes.push({ tone: 'gold', title: 'Verification incomplete', body: `You have completed ${stepsDone} of ${stepsTotal} steps. Continue where you left off to finish your KYC/KYB verification.` })
  } else {
    notes.push({ tone: 'gold', title: 'Start your verification', body: 'Begin KYC/KYB verification to activate your FinxaPay account. Start by choosing your account type.' })
  }

  const notification = (n: Note) => `
    <div class="alert ${ALERT_TONE[n.tone]}" style="margin-bottom:12px;">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ALERT_ICON[n.tone]}</svg>
      <div><strong>${esc(n.title)}.</strong> ${esc(n.body)}</div>
    </div>`

  const notificationsCard = `
    <div class="card" style="margin-bottom:16px;">
      <div class="card-header">
        <div class="card-header-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
          </svg>
        </div>
        <div class="card-header-text">
          <h3>Notifications</h3>
          <p>Updates about your verification and account</p>
        </div>
      </div>
      ${notes.map(notification).join('')}
    </div>`

  const statsHtml = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon stat-icon-blue">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
        </div>
        <div class="stat-body">
          <div class="stat-value">${esc(accountLabel)}</div>
          <div class="stat-label">Account Type</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon stat-icon-green">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
          </svg>
        </div>
        <div class="stat-body">
          <div class="stat-value">${esc(status.label)}</div>
          <div class="stat-label">Verification Status</div>
        </div>
        <span class="badge ${BADGE_TONE[status.tone]}">${status.tone === 'green' ? '✓ ' : ''}${esc(status.label)}</span>
      </div>

      <div class="stat-card">
        <div class="stat-icon stat-icon-gold">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
          </svg>
        </div>
        <div class="stat-body">
          <div class="stat-value">${stepsDone} / ${stepsTotal}</div>
          <div class="stat-label">Steps Completed</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon stat-icon-green">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
        </div>
        <div class="stat-body">
          <div class="stat-value">${submitted ? 'Submitted' : 'Draft'}</div>
          <div class="stat-label">Compliance Check</div>
        </div>
      </div>
    </div>`

  const progressCard = `
    <div class="card" style="margin-top:4px;margin-bottom:16px;">
      <div class="card-header">
        <div class="card-header-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 12l2 2 4-4"/>
          </svg>
        </div>
        <div class="card-header-text">
          <h3>Verification Progress</h3>
          <p>${complete ? 'All steps complete' : `${stepsDone} of ${stepsTotal} steps complete`}</p>
        </div>
      </div>
      <div class="dash-progress"><div class="dash-progress-bar" style="width:${pct}%"></div></div>
    </div>`

  // ── Quick actions tailored to KYC/KYB state. ──
  const primaryAction = submitted
    ? { href: '/kyc/review', label: 'View Application', highlight: false, badge: '' }
    : complete
      ? { href: '/kyc/review', label: 'Review & Submit', highlight: true, badge: 'Ready' }
      : nextStep
        ? { href: nextStep.path, label: `Continue: ${nextStep.label}`, highlight: true, badge: 'Required' }
        : { href: '/kyc', label: accountType ? 'Continue Verification' : 'Start Verification', highlight: true, badge: 'Required' }

  const action = (href: string, label: string, icon: string, highlight = false, badge = '') => `
    <a href="${href}" class="quick-action-btn${highlight ? ' quick-action-highlight' : ''}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>
      <span>${esc(label)}</span>
      ${badge ? `<span class="quick-badge">${esc(badge)}</span>` : ''}
    </a>`

  const quickActions = `
    <div class="card" style="margin-top:4px;">
      <div class="card-header">
        <div class="card-header-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
          </svg>
        </div>
        <div class="card-header-text">
          <h3>Quick Actions</h3>
          <p>Manage your KYC / KYB verification</p>
        </div>
      </div>
      <div class="quick-actions-grid">
        ${action(primaryAction.href, primaryAction.label, '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>', primaryAction.highlight, primaryAction.badge)}
        ${action('/kyc/documents', 'Upload Documents', '<path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/>')}
        ${action('/kyc/review', 'Review Application', '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>')}
      </div>
    </div>`

  const content = `
    <div class="page-header">
      <h1>${greeting}, ${esc(userName.split(' ')[0])} 👋</h1>
      <p>Welcome to FinxaPay Global. Track and complete your KYC / KYB verification here.</p>
    </div>

    ${notificationsCard}
    ${statsHtml}
    ${progressCard}
    ${quickActions}

    <style>
      .dash-progress{height:9px;border-radius:100px;background:var(--gray-200);overflow:hidden}
      .dash-progress-bar{height:100%;border-radius:100px;background:var(--green-700);transition:width .4s ease}
      .alert-info{background:#eff6ff;color:#1e40af;border:1px solid #bfdbfe}
      .badge-blue{background:#dbeafe;color:#1e40af}
    </style>`

  return dashboardLayout({
    title: 'Dashboard',
    userName,
    userEmail,
    navItems: buildNavItems('dashboard', accountType),
    content,
  })
}
