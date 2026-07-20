'use client'

import { useState } from 'react'
import { usePortalData, useSaver, postJSON } from '@/app/_lib/api'
import { LoadingScreen, ErrorScreen } from '@/app/_components/LoadingScreen'
import { KycStepShell, SectionNav, type KycState } from '@/app/_components/KycStepShell'
import { Card } from '@/app/_components/ui'
import { Icon } from '@/app/_components/icons'
import type { KycProfile, KybProfile, BeneficialOwner, KycBankAccount } from '@/src/lib/kyc'

interface ReviewData {
  profile: KycProfile
  kyb: KybProfile | null
  owners: BeneficialOwner[]
  bank: KycBankAccount | null
  docTypes: string[]
}
interface Resp extends KycState {
  data: ReviewData
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="summary-row">
      <span className="summary-label">{label}</span>
      <span className="summary-value">{value || '—'}</span>
    </div>
  )
}

function Summary({ title, editHref, locked, children }: { title: string; editHref: string; locked: boolean; children: React.ReactNode }) {
  return (
    <div className="summary-block">
      <div className="summary-head">
        <h4>{title}</h4>
        {!locked ? (
          <a href={editHref} className="summary-edit">
            <Icon.pencil /> Edit
          </a>
        ) : null}
      </div>
      {children}
    </div>
  )
}

function ReviewForm({ state, data }: { state: KycState; data: ReviewData }) {
  const { error, saving, run, setError } = useSaver()
  const [agreed, setAgreed] = useState(false)
  const locked = state.locked
  const p = data.profile
  const isBusiness = state.accountType === 'business'

  function submit() {
    if (!agreed) {
      setError('You must accept the terms to submit your application.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    run(() => postJSON('/kyc/review/submit', { terms_accepted: true }))
  }

  return (
    <KycStepShell
      state={state}
      activeKey="review"
      title="Review & Submit"
      subtitle="Review your information carefully before submitting for compliance review."
      statusBadge={locked ? 'Submitted' : undefined}
      error={error}
    >
      <Card title="Application Summary" sub="Confirm every section is accurate. You can edit before submitting." icon={<Icon.review />}>
        <Summary title="About You" editHref="/kyc/account-representative" locked={locked}>
          <Row label="Account Type" value={isBusiness ? 'Business (KYB)' : 'Individual (KYC)'} />
          <Row label="Name" value={[p.first_name, p.middle_name, p.last_name, p.suffix].filter(Boolean).join(' ')} />
          <Row label="Date of Birth" value={p.date_of_birth} />
          <Row label="Email" value={p.email} />
          <Row label="Mobile" value={p.mobile} />
          <Row label="Citizenship" value={p.citizenship} />
          <Row label="Employment" value={p.employment_status} />
        </Summary>

        <Summary title="Identity" editHref="/kyc/verify-identity" locked={locked}>
          <Row label="ID Type" value={p.id_type} />
          <Row label="ID Number" value={p.id_number} />
          <Row label="Nationality" value={p.nationality} />
          <Row label="Occupation" value={p.occupation} />
          <Row label="Annual Income" value={p.annual_income} />
          <Row label="Source of Income" value={p.source_of_income} />
          <Row label="Account Purpose" value={p.account_purpose} />
        </Summary>

        {isBusiness && data.kyb ? (
          <Summary title="Business" editHref="/kyc/business-details" locked={locked}>
            <Row label="Legal Name" value={data.kyb.legal_business_name} />
            <Row label="DBA" value={data.kyb.dba_name} />
            <Row label="EIN" value={data.kyb.ein} />
            <Row label="Entity Type" value={data.kyb.entity_type} />
            <Row label="State of Incorporation" value={data.kyb.state_of_incorp} />
            <Row label="Officer" value={[data.kyb.officer_name, data.kyb.officer_title].filter(Boolean).join(' · ')} />
            <Row label="Beneficial Owners" value={data.owners.map((o) => `${o.full_name}${o.ownership != null ? ` (${o.ownership}%)` : ''}`).join(', ')} />
          </Summary>
        ) : null}

        <Summary title="Address" editHref="/kyc/address-details" locked={locked}>
          <Row label="Address" value={[p.street1, p.street2, p.city, p.state, p.postal_code, p.country].filter(Boolean).join(', ')} />
        </Summary>

        <Summary title="Payout Bank" editHref="/kyc/bank-account" locked={locked}>
          <Row label="Bank" value={data.bank?.bank_name} />
          <Row label="Account Type" value={data.bank?.account_type} />
          <Row label="Account Holder" value={data.bank?.account_holder} />
          <Row label="Account Number" value={data.bank?.account_number ? `••••${data.bank.account_number.slice(-4)}` : ''} />
        </Summary>

        <Summary title="Documents" editHref="/kyc/documents" locked={locked}>
          <Row label="Uploaded" value={`${data.docTypes.length} document(s)`} />
        </Summary>
      </Card>

      {locked ? (
        <div className="alert alert-success" role="status" style={{ marginBottom: 16 }}>
          <Icon.successCircle />
          <span>
            <strong>Submitted for review.</strong> Our compliance team is reviewing your application. You&apos;ll be notified once a decision is made.
          </span>
        </div>
      ) : (
        <Card title="Terms & Submission" sub="Final confirmation before compliance review." icon={<Icon.shield />}>
          <label className="kyc-check">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>I confirm the information provided is accurate and I agree to FinxaPay&apos;s Terms of Service and Privacy Policy.</span>
          </label>
          <SectionNav prevHref="/kyc/documents" label="Submit Application" onContinue={submit} loading={saving} />
        </Card>
      )}
    </KycStepShell>
  )
}

export default function Page() {
  const { loading, data, error } = usePortalData<Resp>('/kyc/review')
  if (loading) return <LoadingScreen label="Loading…" />
  if (error || !data) return <ErrorScreen message={error ?? 'Failed to load.'} />
  return <ReviewForm state={data} data={data.data} />
}
