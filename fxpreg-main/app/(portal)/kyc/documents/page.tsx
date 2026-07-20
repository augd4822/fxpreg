'use client'

import { useRef, useState } from 'react'
import { usePortalData, useSaver, postJSON, uploadDocument } from '@/app/_lib/api'
import { LoadingScreen, ErrorScreen } from '@/app/_components/LoadingScreen'
import { KycStepShell, SectionNav, type KycState } from '@/app/_components/KycStepShell'
import { Card } from '@/app/_components/ui'
import { Icon } from '@/app/_components/icons'
import { prevStep, requiredDocs, type AccountType } from '@/src/lib/kyc'

interface Resp extends KycState {
  data: { keys: Record<string, string> }
}

function DocUploader({
  field,
  label,
  required,
  initialKey,
  locked,
  onChange,
}: {
  field: string
  label: string
  required: boolean
  initialKey: string
  locked: boolean
  onChange: (field: string, key: string) => void
}) {
  const [key, setKey] = useState(initialKey)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  async function onFile(file: File | undefined) {
    if (!file) return
    setErr(null)
    setBusy(true)
    try {
      const k = await uploadDocument(field, file)
      setKey(k)
      onChange(field, k)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed.')
    } finally {
      setBusy(false)
    }
  }

  const cardCls = busy ? 'doc-upload-card uploading' : key ? 'doc-upload-card uploaded' : 'doc-upload-card'

  return (
    <div className={cardCls}>
      <div className="doc-icon">
        <Icon.file />
      </div>
      <div className="doc-info">
        <div className="doc-label">
          {label}
          {required ? <span className="req">*</span> : null}
        </div>
        <div className="doc-status">
          {err ? (
            <span style={{ color: '#ef4444' }}>✗ {err}</span>
          ) : busy ? (
            <span className="doc-uploading">⟳ Uploading…</span>
          ) : key ? (
            <span className="doc-done">✓ Uploaded</span>
          ) : (
            <span className="doc-pending">Not uploaded</span>
          )}
        </div>
      </div>
      {!locked ? (
        <>
          <input
            ref={inputRef}
            type="file"
            accept="image/webp,.webp"
            hidden
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          <label className="doc-upload-btn" onClick={() => (busy ? null : inputRef.current?.click())}>
            <Icon.upload /> {key ? 'Replace' : 'Upload'}
          </label>
        </>
      ) : null}
    </div>
  )
}

function DocumentsForm({ state, keys: initialKeys }: { state: KycState; keys: Record<string, string> }) {
  const { error, saving, run, setError } = useSaver()
  const [keys, setKeys] = useState<Record<string, string>>(initialKeys)
  const locked = state.locked
  const prevHref = prevStep('documents', state.accountType)?.path ?? null
  const docs = requiredDocs(state.accountType as AccountType)

  const onDoc = (field: string, key: string) => setKeys((k) => ({ ...k, [field]: key }))

  function save() {
    const missing = docs.filter((d) => !d.businessOnly && !keys[d.field])
    if (missing.length) {
      setError(`Please upload: ${missing.map((d) => d.label).join(', ')}.`)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    run(() => postJSON('/kyc/documents/save', { keys }))
  }

  return (
    <KycStepShell state={state} activeKey="documents" title="Upload Docs" subtitle="Upload the documents required to verify your account." error={error}>
      <Card title="Upload Documents" sub="WebP images only, max 2MB each." icon={<Icon.file />}>
        <div className="docs-grid">
          {docs.map((d) => (
            <DocUploader key={d.field} field={d.field} label={d.label} required={!d.businessOnly} initialKey={keys[d.field] ?? ''} locked={locked} onChange={onDoc} />
          ))}
        </div>
      </Card>
      <SectionNav prevHref={prevHref} label="Save & Continue →" onContinue={save} loading={saving} disabled={locked} />
    </KycStepShell>
  )
}

export default function Page() {
  const { loading, data, error } = usePortalData<Resp>('/kyc/documents')
  if (loading) return <LoadingScreen label="Loading…" />
  if (error || !data) return <ErrorScreen message={error ?? 'Failed to load.'} />
  return <DocumentsForm state={data} keys={data.data.keys} />
}
