'use client'

import { useState } from 'react'
import { usePortalData, useSaver, postJSON } from '@/app/_lib/api'
import { LoadingScreen, ErrorScreen } from '@/app/_components/LoadingScreen'
import { KycStepShell, SectionNav, type KycState } from '@/app/_components/KycStepShell'
import { Card, Field, SelectField } from '@/app/_components/ui'
import { Icon } from '@/app/_components/icons'
import { ENTITY_TYPES, opts } from '@/app/_lib/options'
import { prevStep, type KybProfile, type BeneficialOwner } from '@/src/lib/kyc'

interface Resp extends KycState {
  data: { kyb: KybProfile | null; owners: BeneficialOwner[] }
}

interface OwnerRow {
  full_name: string
  title: string
  ownership: string
}

function BusinessForm({ state, kyb, owners }: { state: KycState; kyb: KybProfile | null; owners: BeneficialOwner[] }) {
  const v = kyb ?? ({} as Partial<KybProfile>)
  const { error, saving, run } = useSaver()
  const [form, setForm] = useState({
    legal_business_name: v.legal_business_name ?? '',
    dba_name: v.dba_name ?? '',
    ein: v.ein ?? '',
    entity_type: v.entity_type ?? '',
    state_of_incorp: v.state_of_incorp ?? '',
    business_website: v.business_website ?? '',
    officer_name: v.officer_name ?? '',
    officer_title: v.officer_title ?? '',
    officer_ownership: v.officer_ownership != null ? String(v.officer_ownership) : '',
  })
  const set = (k: keyof typeof form) => (val: string) => setForm((f) => ({ ...f, [k]: val }))
  const [rows, setRows] = useState<OwnerRow[]>(
    owners.length
      ? owners.map((o) => ({ full_name: o.full_name ?? '', title: o.title ?? '', ownership: o.ownership != null ? String(o.ownership) : '' }))
      : [{ full_name: '', title: '', ownership: '' }]
  )
  const locked = state.locked
  const prevHref = prevStep('business-details', state.accountType)?.path ?? null

  const setRow = (i: number, k: keyof OwnerRow) => (val: string) =>
    setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, [k]: val } : r)))
  const addOwner = () => setRows((rs) => [...rs, { full_name: '', title: '', ownership: '' }])
  const removeOwner = (i: number) => setRows((rs) => (rs.length > 1 ? rs.filter((_, idx) => idx !== i) : rs))

  function save() {
    const cleanOwners = rows.filter((r) => r.full_name.trim()).map((r) => ({ full_name: r.full_name.trim(), title: r.title.trim(), ownership: r.ownership.trim() }))
    run(() => postJSON('/kyc/business-details/save', { ...form, owners: cleanOwners }))
  }

  return (
    <KycStepShell state={state} activeKey="business-details" title="Business Details" subtitle="Business & beneficial owner information for KYB." error={error}>
      <Card title="Business Details" sub="Business (KYB) verification — only shown for business accounts." icon={<Icon.briefcase />}>
        <div className="form-grid">
          <Field id="legal_business_name" label="Legal Business Name" value={form.legal_business_name} onChange={set('legal_business_name')} required maxLength={120} disabled={locked} />
          <Field id="dba_name" label="DBA (Doing Business As)" value={form.dba_name} onChange={set('dba_name')} maxLength={120} disabled={locked} />
          <Field id="ein" label="EIN" value={form.ein} onChange={set('ein')} required placeholder="12-3456789" maxLength={20} disabled={locked} />
          <SelectField id="entity_type" label="Entity Type" value={form.entity_type} onChange={set('entity_type')} required options={opts(ENTITY_TYPES)} disabled={locked} />
          <Field id="state_of_incorp" label="State of Incorporation" value={form.state_of_incorp} onChange={set('state_of_incorp')} required maxLength={60} disabled={locked} />
          <Field id="business_website" label="Business Website" value={form.business_website} onChange={set('business_website')} type="url" placeholder="https://" maxLength={150} disabled={locked} />
        </div>
      </Card>

      <Card title="Officer Details" sub="Primary officer of the business." icon={<Icon.user />}>
        <div className="form-grid">
          <Field id="officer_name" label="Officer Name" value={form.officer_name} onChange={set('officer_name')} required maxLength={100} disabled={locked} />
          <Field id="officer_title" label="Officer Title" value={form.officer_title} onChange={set('officer_title')} required maxLength={80} disabled={locked} />
          <Field id="officer_ownership" label="Ownership %" value={form.officer_ownership} onChange={set('officer_ownership')} inputMode="decimal" placeholder="100" disabled={locked} />
        </div>
      </Card>

      <Card title="Beneficial Owners" sub="Anyone owning 25%+ — required for KYB compliance." icon={<Icon.user />}>
        {rows.map((r, i) => (
          <div className="bo-row form-grid" key={i} style={{ marginBottom: 10 }}>
            <Field id={`bo_name_${i}`} label="Owner Full Name" value={r.full_name} onChange={setRow(i, 'full_name')} placeholder="Jane Doe" disabled={locked} />
            <Field id={`bo_title_${i}`} label="Title" value={r.title} onChange={setRow(i, 'title')} placeholder="Director" disabled={locked} />
            <Field id={`bo_own_${i}`} label="Ownership %" value={r.ownership} onChange={setRow(i, 'ownership')} inputMode="decimal" placeholder="25" disabled={locked} />
            {!locked && rows.length > 1 ? (
              <button type="button" className="bo-remove" onClick={() => removeOwner(i)}>
                Remove
              </button>
            ) : null}
          </div>
        ))}
        {!locked ? (
          <button type="button" className="btn-secondary btn-add-owner" onClick={addOwner}>
            + Add Beneficial Owner
          </button>
        ) : null}
      </Card>

      <SectionNav prevHref={prevHref} label="Save & Continue →" onContinue={save} loading={saving} disabled={locked} />
    </KycStepShell>
  )
}

export default function Page() {
  const { loading, data, error } = usePortalData<Resp>('/kyc/business-details')
  if (loading) return <LoadingScreen label="Loading…" />
  if (error || !data) return <ErrorScreen message={error ?? 'Failed to load.'} />
  return <BusinessForm state={data} kyb={data.data.kyb} owners={data.data.owners} />
}
