'use client'

import type { ReactNode } from 'react'
import { stepPosition, visibleSteps, type AccountType, type KycStepKey } from '@/src/lib/kyc'
import { PortalShell } from './PortalShell'
import { Alert } from './ui'
import { Icon } from './icons'

export interface KycState {
  user: { name: string; email: string }
  accountType: AccountType | null
  doneKeys: KycStepKey[]
  locked: boolean
}

export function KycStepShell({
  state,
  activeKey,
  title,
  subtitle,
  statusBadge,
  error,
  children,
}: {
  state: KycState
  activeKey: KycStepKey
  title: string
  subtitle: string
  statusBadge?: string
  error?: string | null
  children: ReactNode
}) {
  const steps = visibleSteps(state.accountType)
  const { index, total } = stepPosition(activeKey, state.accountType)
  const done = new Set(state.doneKeys)

  return (
    <PortalShell
      title={title}
      userName={state.user.name}
      userEmail={state.user.email}
      active={activeKey}
      accountType={state.accountType}
    >
      <div className="page-header">
        <div className="kyc-head-row">
          <h1>{title}</h1>
          <span className="kyc-step-chip">
            Step {index} of {total}
            {statusBadge ? ` · ${statusBadge}` : ''}
          </span>
        </div>
        <p>{subtitle}</p>
      </div>

      <div className="kyc-stepper" aria-hidden="true">
        {steps.map((s, i) => {
          const isActive = s.key === activeKey
          const isDone = done.has(s.key) && !isActive
          const cls = isActive ? 'kyc-dot active' : isDone ? 'kyc-dot done' : 'kyc-dot'
          return (
            <span key={s.key} className="kyc-step-node">
              <span className={cls} title={s.label}>
                {isDone ? '✓' : i + 1}
              </span>
              {i < steps.length - 1 ? <span className={`kyc-line${isDone ? ' done' : ''}`} /> : null}
            </span>
          )
        })}
      </div>

      {state.locked ? (
        <div className="alert alert-info kyc-locked-banner" role="status">
          <Icon.lock />
          <span>
            <strong>Application submitted.</strong> Your details are locked for compliance review and can
            no longer be edited.
          </span>
        </div>
      ) : null}

      {error ? <Alert tone="error">{error}</Alert> : null}

      {children}
    </PortalShell>
  )
}

export function SectionNav({
  prevHref,
  label,
  onContinue,
  loading,
  disabled,
}: {
  prevHref: string | null
  label: string
  onContinue: () => void
  loading?: boolean
  disabled?: boolean
}) {
  return (
    <div className="section-nav">
      {prevHref ? (
        <a href={prevHref} className="btn-secondary btn-back">
          ← Back
        </a>
      ) : (
        <span />
      )}
      <button type="button" className="btn-primary" onClick={onContinue} disabled={loading || disabled}>
        {loading ? 'Saving…' : label}
      </button>
    </div>
  )
}
