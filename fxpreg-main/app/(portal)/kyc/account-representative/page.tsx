'use client'

import { useState } from 'react'
import { usePortalData, useSaver, postJSON } from '@/app/_lib/api'
import { LoadingScreen, ErrorScreen } from '@/app/_components/LoadingScreen'
import { KycStepShell, SectionNav, type KycState } from '@/app/_components/KycStepShell'
import { Card, Field, SelectField } from '@/app/_components/ui'
import { Icon } from '@/app/_components/icons'
import { EMPLOYMENT, opts } from '@/app/_lib/options'
import type { AccountType, KycProfile } from '@/src/lib/kyc'

interface Resp extends KycState {
  data: KycProfile | null
}

const today = new Date().toISOString().split('T')[0]

function AboutForm({ state, profile }: { state: KycState; profile: KycProfile | null }) {
  const v = profile ?? ({} as Partial<KycProfile>)
  const { error, saving, run, setError } = useSaver()
  const [accountType, setAccountType] = useState<AccountType | null>(v.account_type ?? state.accountType ?? null)
  const [form, setForm] = useState({
    first_name: v.first_name ?? '',
    middle_name: v.middle_name ?? '',
    last_name: v.last_name ?? '',
    suffix: v.suffix ?? '',
    date_of_birth: v.date_of_birth ?? '',
    citizenship: v.citizenship ?? '',
    employment_status: v.employment_status ?? '',
  })
  const set = (k: keyof typeof form) => (val: string) => setForm((f) => ({ ...f, [k]: val }))
  const locked = state.locked

  function save() {
    if (!accountType) {
      setError('Please select an account type to continue.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    run(() => postJSON('/kyc/account-representative/save', { account_type: accountType, ...form }))
  }

  const choice = (val: AccountType, title: string, desc: string) => (
    <label
      className={`kyc-choice${accountType === val ? ' selected' : ''}`}
      onClick={() => !locked && setAccountType(val)}
    >
      <input type="radio" name="account_type" value={val} checked={accountType === val} readOnly disabled={locked} />
      <div className="kyc-choice-title">{title}</div>
      <div className="kyc-choice-desc">{desc}</div>
    </label>
  )

  return (
    <KycStepShell
      state={{ ...state, accountType }}
      activeKey="account-representative"
      title="About You"
      subtitle="Tell us who is opening this account. Account Type is required first."
      error={error}
    >
      <Card title="Account Type" sub="This determines the rest of your registration — choose carefully." icon={<Icon.user />}>
        <div className="kyc-choice-grid">
          {choice('individual', 'Individual', 'Personal account for freelancers & individuals')}
          {choice('business', 'Business', 'Company account (adds KYB business verification)')}
        </div>
      </Card>

      <Card
        title="About You"
        sub="Legal name & personal details of the account representative. Email and mobile from your registration are kept on file."
        icon={<Icon.idCard />}
      >
        <div className="form-grid">
          <Field id="first_name" label="Legal First Name" value={form.first_name} onChange={set('first_name')} required maxLength={60} disabled={locked} />
          <Field id="middle_name" label="Middle Name" value={form.middle_name} onChange={set('middle_name')} maxLength={60} disabled={locked} />
          <Field id="last_name" label="Last Name" value={form.last_name} onChange={set('last_name')} required maxLength={60} disabled={locked} />
          <Field id="suffix" label="Suffix" value={form.suffix} onChange={set('suffix')} placeholder="Jr., Sr., III" maxLength={10} disabled={locked} />
          <Field id="date_of_birth" label="Date of Birth" value={form.date_of_birth} onChange={set('date_of_birth')} type="date" required max={today} disabled={locked} />
          <Field id="citizenship" label="Country of Citizenship" value={form.citizenship} onChange={set('citizenship')} required maxLength={60} disabled={locked} />
          <SelectField id="employment_status" label="Employment Status" value={form.employment_status} onChange={set('employment_status')} required options={opts(EMPLOYMENT)} disabled={locked} />
        </div>
      </Card>

      <SectionNav prevHref={null} label="Save & Continue →" onContinue={save} loading={saving} disabled={locked} />
    </KycStepShell>
  )
}

export default function Page() {
  const { loading, data, error } = usePortalData<Resp>('/kyc/account-representative')
  if (loading) return <LoadingScreen label="Loading…" />
  if (error || !data) return <ErrorScreen message={error ?? 'Failed to load.'} />
  return <AboutForm state={data} profile={data.data} />
}
