import { Hono } from 'hono'
import type { Bindings } from '../lib/types'
import { requireAuth } from '../lib/auth'
import {
  completedStepKeys,
  normalizeAccountType,
  visibleSteps,
  type KycProfile,
} from '../lib/kyc'

export const dashboardRoute = new Hono<{ Bindings: Bindings }>()

// GET /api/dashboard — everything the dashboard home screen renders.
dashboardRoute.get('/', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)

  const profile = await c.env.DB
    .prepare('SELECT * FROM kyc_profiles WHERE user_id = ?1 LIMIT 1')
    .bind(user.userId)
    .first<KycProfile>()

  const accountType = normalizeAccountType(profile?.account_type)
  const steps = visibleSteps(accountType)
  const done = new Set(completedStepKeys(profile))

  // The Review step is the submission action itself — progress is measured over
  // the data-entry steps that precede it.
  const dataSteps = steps.filter((s) => s.key !== 'review')
  const stepsDone = dataSteps.filter((s) => done.has(s.key)).length
  const nextStep = dataSteps.find((s) => !done.has(s.key)) ?? null

  return c.json({
    user: { name: user.name, email: user.email },
    accountType,
    kycStatus: profile?.kyc_status ?? 'draft',
    stepsTotal: dataSteps.length,
    stepsDone,
    nextStep: nextStep ? { path: nextStep.path, label: nextStep.label } : null,
    doneKeys: completedStepKeys(profile),
  })
})
