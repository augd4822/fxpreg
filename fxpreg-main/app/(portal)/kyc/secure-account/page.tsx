'use client'

import { useState } from 'react'
import { usePortalData, useSaver, postJSON } from '@/app/_lib/api'
import { LoadingScreen, ErrorScreen } from '@/app/_components/LoadingScreen'
import { KycStepShell, SectionNav, type KycState } from '@/app/_components/KycStepShell'
import { Card, Field, SelectField } from '@/app/_components/ui'
import { Icon } from '@/app/_components/icons'
import { SECURITY_QUESTIONS, opts } from '@/app/_lib/options'
import { prevStep } from '@/src/lib/kyc'

interface SecureData {
  two_fa_enabled: number | null
  backup_codes_saved: number | null
  security_question: string | null
}
interface Resp extends KycState {
  data: SecureData | null
}

function SecureForm({ state, data }: { state: KycState; data: SecureData | null }) {
  const { error, saving, run } = useSaver()
  const [question, setQuestion] = useState(data?.security_question ?? '')
  const [answer, setAnswer] = useState('')
  const [twoFa, setTwoFa] = useState(!!data?.two_fa_enabled)
  const [backup, setBackup] = useState(!!data?.backup_codes_saved)
  const locked = state.locked
  const prevHref = prevStep('secure-account', state.accountType)?.path ?? null
  const hasSavedAnswer = !!data?.security_question

  return (
    <KycStepShell state={state} activeKey="secure-account" title="Secure Account" subtitle="Add an extra layer of protection to your account." error={error}>
      <Card title="Account Security" sub="Set up a recovery question and enable extra protection." icon={<Icon.lock />}>
        <div className="form-grid">
          <SelectField id="security_question" label="Security Question" value={question} onChange={setQuestion} required span options={opts(SECURITY_QUESTIONS)} disabled={locked} />
          <Field
            id="security_answer"
            label="Security Answer"
            value={answer}
            onChange={setAnswer}
            type="password"
            required
            span
            maxLength={120}
            disabled={locked}
            placeholder={hasSavedAnswer ? 'Saved — re-enter to change' : 'Your answer'}
            icon={<Icon.lock />}
          />
        </div>

        <label className="kyc-check">
          <input type="checkbox" checked={twoFa} onChange={(e) => setTwoFa(e.target.checked)} disabled={locked} />
          <span>Enable two-factor authentication (2FA) on my account</span>
        </label>
        <label className="kyc-check">
          <input type="checkbox" checked={backup} onChange={(e) => setBackup(e.target.checked)} disabled={locked} />
          <span>I have saved my backup recovery codes in a safe place</span>
        </label>
      </Card>

      <SectionNav
        prevHref={prevHref}
        label="Save & Continue →"
        onContinue={() => run(() => postJSON('/kyc/secure-account/save', { security_question: question, security_answer: answer, two_fa_enabled: twoFa, backup_codes_saved: backup }))}
        loading={saving}
        disabled={locked}
      />
    </KycStepShell>
  )
}

export default function Page() {
  const { loading, data, error } = usePortalData<Resp>('/kyc/secure-account')
  if (loading) return <LoadingScreen label="Loading…" />
  if (error || !data) return <ErrorScreen message={error ?? 'Failed to load.'} />
  return <SecureForm state={data} data={data.data} />
}
