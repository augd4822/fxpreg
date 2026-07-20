'use client'

import { useState } from 'react'
import { usePortalData, useSaver, postJSON } from '@/app/_lib/api'
import { LoadingScreen, ErrorScreen } from '@/app/_components/LoadingScreen'
import { KycStepShell, SectionNav, type KycState } from '@/app/_components/KycStepShell'
import { Card, Field, SelectField } from '@/app/_components/ui'
import { Icon } from '@/app/_components/icons'
import { ID_TYPES, INCOME, SOURCE_OF_INCOME, ACCOUNT_PURPOSE, opts } from '@/app/_lib/options'
import { prevStep, type KycProfile } from '@/src/lib/kyc'

interface Resp extends KycState {
  data: KycProfile | null
}

function IdentityForm({ state, profile }: { state: KycState; profile: KycProfile | null }) {
  const v = profile ?? ({} as Partial<KycProfile>)
  const { error, saving, run } = useSaver()
  const [form, setForm] = useState({
    id_type: v.id_type ?? '',
    id_number: v.id_number ?? '',
    nationality: v.nationality ?? '',
    occupation: v.occupation ?? '',
    annual_income: v.annual_income ?? '',
    source_of_income: v.source_of_income ?? '',
    account_purpose: v.account_purpose ?? '',
  })
  const set = (k: keyof typeof form) => (val: string) => setForm((f) => ({ ...f, [k]: val }))
  const locked = state.locked
  const prevHref = prevStep('verify-identity', state.accountType)?.path ?? null

  return (
    <KycStepShell state={state} activeKey="verify-identity" title="Verify Identity" subtitle="Confirm your identity for KYC compliance." error={error}>
      <Card title="Verify Identity" sub="Individual (KYC) verification details." icon={<Icon.idCard />}>
        <div className="form-grid">
          <SelectField id="id_type" label="ID Type" value={form.id_type} onChange={set('id_type')} required options={ID_TYPES} disabled={locked} />
          <Field id="id_number" label="ID / Document Number" value={form.id_number} onChange={set('id_number')} required maxLength={40} disabled={locked} />
          <Field id="nationality" label="Nationality" value={form.nationality} onChange={set('nationality')} required maxLength={60} disabled={locked} />
          <Field id="occupation" label="Occupation" value={form.occupation} onChange={set('occupation')} required maxLength={80} disabled={locked} />
          <SelectField id="annual_income" label="Annual Income" value={form.annual_income} onChange={set('annual_income')} required options={opts(INCOME)} disabled={locked} />
          <SelectField id="source_of_income" label="Source of Income" value={form.source_of_income} onChange={set('source_of_income')} required options={opts(SOURCE_OF_INCOME)} disabled={locked} />
          <SelectField id="account_purpose" label="Account Purpose" value={form.account_purpose} onChange={set('account_purpose')} required span options={opts(ACCOUNT_PURPOSE)} disabled={locked} />
        </div>
      </Card>
      <SectionNav prevHref={prevHref} label="Save & Continue →" onContinue={() => run(() => postJSON('/kyc/verify-identity/save', form))} loading={saving} disabled={locked} />
    </KycStepShell>
  )
}

export default function Page() {
  const { loading, data, error } = usePortalData<Resp>('/kyc/verify-identity')
  if (loading) return <LoadingScreen label="Loading…" />
  if (error || !data) return <ErrorScreen message={error ?? 'Failed to load.'} />
  return <IdentityForm state={data} profile={data.data} />
}
