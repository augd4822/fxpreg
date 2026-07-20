'use client'

import { usePortalData } from '@/app/_lib/api'
import { PortalShell } from '@/app/_components/PortalShell'
import { LoadingScreen, ErrorScreen } from '@/app/_components/LoadingScreen'
import { Icon } from '@/app/_components/icons'
import type { AccountType } from '@/src/lib/kyc'

interface DashboardData {
  user: { name: string; email: string }
  accountType: AccountType | null
  kycStatus: string
  stepsTotal: number
  stepsDone: number
  nextStep: { path: string; label: string } | null
}

type Tone = 'green' | 'gold' | 'blue' | 'red'

const STATUS_META: Record<string, { label: string; tone: Tone }> = {
  draft: { label: 'Draft', tone: 'gold' },
  pending: { label: 'In Review', tone: 'blue' },
  approved: { label: 'Approved', tone: 'green' },
  needs_info: { label: 'Needs Info', tone: 'red' },
}
const BADGE_TONE: Record<Tone, string> = { green: 'badge-green', gold: 'badge-gold', blue: 'badge-blue', red: 'badge-red' }
const ALERT_TONE: Record<Tone, 'success' | 'warning' | 'info' | 'error'> = {
  green: 'success',
  gold: 'warning',
  blue: 'info',
  red: 'error',
}

interface Note {
  tone: Tone
  title: string
  body: string
}

function buildNotes(d: DashboardData, complete: boolean): Note[] {
  if (d.kycStatus === 'approved')
    return [{ tone: 'green', title: 'Verification approved', body: 'Your identity has been verified. Your FinxaPay account is active.' }]
  if (d.kycStatus === 'pending')
    return [{ tone: 'blue', title: 'Application under review', body: 'Your KYC/KYB submission is being reviewed by our compliance team. No further action is required right now.' }]
  if (d.kycStatus === 'needs_info')
    return [{ tone: 'red', title: 'Action required', body: 'Our compliance team needs additional information before your verification can continue. Please review your application.' }]
  if (complete)
    return [{ tone: 'gold', title: 'Ready to submit', body: 'All verification steps are complete. Review your details and submit your application for compliance review.' }]
  if (d.accountType)
    return [{ tone: 'gold', title: 'Verification incomplete', body: `You have completed ${d.stepsDone} of ${d.stepsTotal} steps. Continue where you left off to finish your KYC/KYB verification.` }]
  return [{ tone: 'gold', title: 'Start your verification', body: 'Begin KYC/KYB verification to activate your FinxaPay account. Start by choosing your account type.' }]
}

function NoteAlert({ note }: { note: Note }) {
  const tone = ALERT_TONE[note.tone]
  const IconEl =
    tone === 'success' ? Icon.successCircle : tone === 'warning' ? Icon.warningTriangle : tone === 'info' ? Icon.infoCircle : Icon.errorCircle
  return (
    <div className={`alert alert-${tone}`} style={{ marginBottom: 12 }}>
      <IconEl />
      <div>
        <strong>{note.title}.</strong> {note.body}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { loading, data, error } = usePortalData<DashboardData>('/dashboard')

  if (loading) return <LoadingScreen label="Loading your dashboard…" />
  if (error || !data) return <ErrorScreen message={error ?? 'Failed to load.'} />

  const submitted = data.kycStatus !== 'draft'
  const complete = data.stepsTotal > 0 && data.stepsDone >= data.stepsTotal
  const status = STATUS_META[data.kycStatus] ?? STATUS_META.draft
  const pct = data.stepsTotal > 0 ? Math.round((data.stepsDone / data.stepsTotal) * 100) : 0
  const accountLabel =
    data.accountType === 'business' ? 'Business (KYB)' : data.accountType === 'individual' ? 'Individual (KYC)' : 'Not selected'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening'
  const firstName = data.user.name.split(' ')[0]

  const primaryAction = submitted
    ? { href: '/kyc/review', label: 'View Application', highlight: false, badge: '' }
    : complete
      ? { href: '/kyc/review', label: 'Review & Submit', highlight: true, badge: 'Ready' }
      : data.nextStep
        ? { href: data.nextStep.path, label: `Continue: ${data.nextStep.label}`, highlight: true, badge: 'Required' }
        : { href: '/kyc/account-representative', label: data.accountType ? 'Continue Verification' : 'Start Verification', highlight: true, badge: 'Required' }

  const notes = buildNotes(data, complete)

  return (
    <PortalShell title="Dashboard" userName={data.user.name} userEmail={data.user.email} active="dashboard" accountType={data.accountType}>
      <div className="page-header">
        <h1>
          {greeting}, {firstName} 👋
        </h1>
        <p>Welcome to FinxaPay Global. Track and complete your KYC / KYB verification here.</p>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <div className="card-header-icon">
            <Icon.bell />
          </div>
          <div className="card-header-text">
            <h3>Notifications</h3>
            <p>Updates about your verification and account</p>
          </div>
        </div>
        {notes.map((n, i) => (
          <NoteAlert key={i} note={n} />
        ))}
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon stat-icon-blue">
            <Icon.user />
          </div>
          <div className="stat-body">
            <div className="stat-value">{accountLabel}</div>
            <div className="stat-label">Account Type</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-icon-green">
            <Icon.review />
          </div>
          <div className="stat-body">
            <div className="stat-value">{status.label}</div>
            <div className="stat-label">Verification Status</div>
          </div>
          <span className={`badge ${BADGE_TONE[status.tone]}`}>
            {status.tone === 'green' ? '✓ ' : ''}
            {status.label}
          </span>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-icon-gold">
            <Icon.clock />
          </div>
          <div className="stat-body">
            <div className="stat-value">
              {data.stepsDone} / {data.stepsTotal}
            </div>
            <div className="stat-label">Steps Completed</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-icon-green">
            <Icon.shield />
          </div>
          <div className="stat-body">
            <div className="stat-value">{submitted ? 'Submitted' : 'Draft'}</div>
            <div className="stat-label">Compliance Check</div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 4, marginBottom: 16 }}>
        <div className="card-header">
          <div className="card-header-icon">
            <Icon.checkSquare />
          </div>
          <div className="card-header-text">
            <h3>Verification Progress</h3>
            <p>{complete ? 'All steps complete' : `${data.stepsDone} of ${data.stepsTotal} steps complete`}</p>
          </div>
        </div>
        <div className="dash-progress">
          <div className="dash-progress-bar" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="card" style={{ marginTop: 4 }}>
        <div className="card-header">
          <div className="card-header-icon">
            <Icon.plusCircle />
          </div>
          <div className="card-header-text">
            <h3>Quick Actions</h3>
            <p>Manage your KYC / KYB verification</p>
          </div>
        </div>
        <div className="quick-actions-grid">
          <a href={primaryAction.href} className={`quick-action-btn${primaryAction.highlight ? ' quick-action-highlight' : ''}`}>
            <Icon.user />
            <span>{primaryAction.label}</span>
            {primaryAction.badge ? <span className="quick-badge">{primaryAction.badge}</span> : null}
          </a>
          <a href="/kyc/documents" className="quick-action-btn">
            <Icon.file />
            <span>Upload Documents</span>
          </a>
          <a href="/kyc/review" className="quick-action-btn">
            <Icon.review />
            <span>Review Application</span>
          </a>
        </div>
      </div>
    </PortalShell>
  )
}
