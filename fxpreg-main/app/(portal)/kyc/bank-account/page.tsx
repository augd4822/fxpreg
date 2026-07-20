'use client'

import { useState } from 'react'
import { usePortalData, useSaver, postJSON } from '@/app/_lib/api'
import { LoadingScreen, ErrorScreen } from '@/app/_components/LoadingScreen'
import { KycStepShell, SectionNav, type KycState } from '@/app/_components/KycStepShell'
import { Card, Field, SelectField, TextareaField } from '@/app/_components/ui'
import { Icon } from '@/app/_components/icons'
import { BANK_ACCT_TYPES, opts } from '@/app/_lib/options'
import { prevStep, type KycBankAccount } from '@/src/lib/kyc'

interface Resp extends KycState {
  data: KycBankAccount | null
}

function BankForm({ state, bank }: { state: KycState; bank: KycBankAccount | null }) {
  const v = bank ?? ({} as Partial<KycBankAccount>)
  const { error, saving, run } = useSaver()
  const [form, setForm] = useState({
    bank_name: v.bank_name ?? '',
    account_type: v.account_type ?? '',
    account_holder: v.account_holder ?? '',
    account_number: v.account_number ?? '',
    routing_swift: v.routing_swift ?? '',
    bank_address: v.bank_address ?? '',
  })
  const set = (k: keyof typeof form) => (val: string) => setForm((f) => ({ ...f, [k]: val }))
  const locked = state.locked
  const prevHref = prevStep('bank-account', state.accountType)?.path ?? null

  return (
    <KycStepShell state={state} activeKey="bank-account" title="Payout Bank" subtitle="Where should we send your funds?" error={error}>
      <Card title="Payout Bank" sub="Bank account used to receive your payouts." icon={<Icon.bank />}>
        <div className="form-grid">
          <Field id="bank_name" label="Bank Name" value={form.bank_name} onChange={set('bank_name')} required maxLength={120} disabled={locked} />
          <SelectField id="account_type" label="Account Type" value={form.account_type} onChange={set('account_type')} required options={opts(BANK_ACCT_TYPES)} disabled={locked} />
          <Field id="account_holder" label="Account Holder Name" value={form.account_holder} onChange={set('account_holder')} required maxLength={120} disabled={locked} />
          <Field id="account_number" label="Account / IBAN Number" value={form.account_number} onChange={set('account_number')} required maxLength={40} disabled={locked} />
          <Field id="routing_swift" label="Routing / SWIFT-BIC / IBAN" value={form.routing_swift} onChange={set('routing_swift')} required span maxLength={40} disabled={locked} />
          <TextareaField id="bank_address" label="Bank Address" value={form.bank_address} onChange={set('bank_address')} span disabled={locked} />
        </div>
      </Card>
      <SectionNav prevHref={prevHref} label="Save & Continue →" onContinue={() => run(() => postJSON('/kyc/bank-account/save', form))} loading={saving} disabled={locked} />
    </KycStepShell>
  )
}

export default function Page() {
  const { loading, data, error } = usePortalData<Resp>('/kyc/bank-account')
  if (loading) return <LoadingScreen label="Loading…" />
  if (error || !data) return <ErrorScreen message={error ?? 'Failed to load.'} />
  return <BankForm state={data} bank={data.data} />
}
