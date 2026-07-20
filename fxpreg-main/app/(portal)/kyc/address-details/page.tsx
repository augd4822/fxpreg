'use client'

import { useState } from 'react'
import { usePortalData, useSaver, postJSON } from '@/app/_lib/api'
import { LoadingScreen, ErrorScreen } from '@/app/_components/LoadingScreen'
import { KycStepShell, SectionNav, type KycState } from '@/app/_components/KycStepShell'
import { Card, Field } from '@/app/_components/ui'
import { Icon } from '@/app/_components/icons'
import { prevStep, type KycProfile } from '@/src/lib/kyc'

interface Resp extends KycState {
  data: KycProfile | null
}

function AddressForm({ state, profile }: { state: KycState; profile: KycProfile | null }) {
  const v = profile ?? ({} as Partial<KycProfile>)
  const { error, saving, run } = useSaver()
  const [form, setForm] = useState({
    street1: v.street1 ?? '',
    street2: v.street2 ?? '',
    city: v.city ?? '',
    state: v.state ?? '',
    postal_code: v.postal_code ?? '',
    country: v.country ?? '',
  })
  const set = (k: keyof typeof form) => (val: string) => setForm((f) => ({ ...f, [k]: val }))
  const locked = state.locked
  const prevHref = prevStep('address-details', state.accountType)?.path ?? null

  return (
    <KycStepShell state={state} activeKey="address-details" title="Your Address" subtitle="Where should we reach you?" error={error}>
      <Card title="Your Address" sub="Residential (or registered business) address." icon={<Icon.mapPin />}>
        <div className="form-grid">
          <Field id="street1" label="Street Address (Line 1)" value={form.street1} onChange={set('street1')} required span maxLength={150} disabled={locked} />
          <Field id="street2" label="Street Address (Line 2)" value={form.street2} onChange={set('street2')} span maxLength={150} disabled={locked} />
          <Field id="city" label="City" value={form.city} onChange={set('city')} required maxLength={80} disabled={locked} />
          <Field id="state" label="State / Province" value={form.state} onChange={set('state')} required maxLength={80} disabled={locked} />
          <Field id="postal_code" label="ZIP / Postal Code" value={form.postal_code} onChange={set('postal_code')} required maxLength={20} disabled={locked} />
          <Field id="country" label="Country" value={form.country} onChange={set('country')} required maxLength={60} disabled={locked} />
        </div>
      </Card>
      <SectionNav prevHref={prevHref} label="Save & Continue →" onContinue={() => run(() => postJSON('/kyc/address-details/save', form))} loading={saving} disabled={locked} />
    </KycStepShell>
  )
}

export default function Page() {
  const { loading, data, error } = usePortalData<Resp>('/kyc/address-details')
  if (loading) return <LoadingScreen label="Loading…" />
  if (error || !data) return <ErrorScreen message={error ?? 'Failed to load.'} />
  return <AddressForm state={data} profile={data.data} />
}
