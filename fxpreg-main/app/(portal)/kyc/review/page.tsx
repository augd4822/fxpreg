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

const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  pending: 'Pending',
  approved: 'Approved',
  needs_info: 'Needs Info',
}

function Item({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="summary-item">
      <span className="k">{label}</span>
      <span className="v">{value && value.length ? value : '—'}</span>
    </div>
  )
}

function ReviewForm({ state, data }: { state: KycState; data: ReviewData }) {
  const { error, saving, run, setError } = useSaver()
  const [agreed, setAgreed] = useState(false)
  const p = data.profile
  const isBusiness = state.accountType === 'business'
  const submitted = p.kyc_status !== 'draft'
  const fullName = [p.first_name, p.middle_name, p.last_name, p.suffix].filter(Boolean).join(' ')

  function submit() {
    if (!agreed) {
      setError('Please accept the Terms & Conditions to submit.')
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
      subtitle="Review everything, then submit for compliance review."
      statusBadge={STATUS_LABEL[p.kyc_status] ?? undefined}
      error={error}
    >
      <Card title="Application Status" sub="Compliance & KYC status of your application.">
        <div className="summary-grid">
          <Item label="Account Type" value={isBusiness ? 'Business' : 'Individual'} />
          <Item label="KYC Status" value={STATUS_LABEL[p.kyc_status] ?? p.kyc_status} />
          <Item label="Compliance Check" value={submitted ? 'Submitted for review' : 'Not yet submitted'} />
          <Item label="Documents on File" value={String(data.docTypes.length)} />
        </div>
      </Card>

      <Card title="About You" sub="Account representative">
        <div className="summary-grid">
          <Item label="Full Name" value={fullName} />
          <Item label="Date of Birth" value={p.date_of_birth} />
          <Item label="Email" value={p.email} />
          <Item label="Mobile" value={p.mobile} />
          <Item label="Citizenship" value={p.citizenship} />
          <Item label="Employment" value={p.employment_status} />
        </div>
      </Card>

      <Card title="Verify Identity" sub="KYC details">
        <div className="summary-grid">
          <Item label="ID Type" value={p.id_type} />
          <Item label="ID Number" value={p.id_number} />
          <Item label="Nationality" value={p.nationality} />
          <Item label="Occupation" value={p.occupation} />
          <Item label="Annual Income" value={p.annual_income} />
          <Item label="Account Purpose" value={p.account_purpose} />
        </div>
      </Card>

      {isBusiness ? (
        <Card title="Business (KYB)" sub={`${data.owners.length} beneficial owner(s)`}>
          <div className="summary-grid">
            <Item label="Legal Name" value={data.kyb?.legal_business_name} />
            <Item label="DBA" value={data.kyb?.dba_name} />
            <Item label="EIN" value={data.kyb?.ein} />
            <Item label="Entity Type" value={data.kyb?.entity_type} />
            <Item label="State of Incorporation" value={data.kyb?.state_of_incorp} />
            <Item label="Website" value={data.kyb?.business_website} />
          </div>
        </Card>
      ) : null}

      <Card title="Address" sub="">
        <div className="summary-grid">
          <Item label="Street" value={[p.street1, p.street2].filter(Boolean).join(', ')} />
          <Item label="City" value={p.city} />
          <Item label="State/Province" value={p.state} />
          <Item label="ZIP/Postal" value={p.postal_code} />
          <Item label="Country" value={p.country} />
        </div>
      </Card>

      <Card title="Payout Bank" sub="">
        <div className="summary-grid">
          <Item label="Bank" value={data.bank?.bank_name} />
          <Item label="Account Type" value={data.bank?.account_type} />
          <Item label="Account Holder" value={data.bank?.account_holder} />
          <Item label="Account Number" value={data.bank?.account_number} />
          <Item label="Routing / SWIFT / IBAN" value={data.bank?.routing_swift} />
        </div>
      </Card>

      <Card title="Terms & Submission" sub="">
        <label className="kyc-check">
          <input
            type="checkbox"
            checked={submitted ? true : agreed}
            disabled={submitted}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          <span>
            I confirm the information above is accurate and I accept the Terms &amp; Conditions and Privacy Policy.
          </span>
        </label>
      </Card>

      {submitted ? (
        <div className="alert alert-success" role="status" style={{ marginBottom: 16 }}>
          <Icon.successCircle />
          <span>
            <strong>Submitted for review.</strong> Our compliance team is reviewing your application. You&apos;ll be
            notified once a decision is made.
          </span>
        </div>
      ) : null}

      <SectionNav
        prevHref="/kyc/documents"
        label={submitted ? 'Application Submitted' : 'Submit Application'}
        onContinue={submit}
        loading={saving}
        disabled={submitted}
      />
    </KycStepShell>
  )
}

export default function Page() {
  const { loading, data, error } = usePortalData<Resp>('/kyc/review')
  if (loading) return <LoadingScreen label="Loading…" />
  if (error || !data) return <ErrorScreen message={error ?? 'Failed to load.'} />
  return <ReviewForm state={data} data={data.data} />
}
