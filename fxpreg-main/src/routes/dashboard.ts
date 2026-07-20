import { Hono } from 'hono'
import type { Bindings } from '../lib/types'
import { requireAuth } from '../lib/auth'
import {
  completedStepKeys,
  normalizeAccountType,
  visibleSteps,
  type KycProfile,
} from '../lib/kyc'
import { dashboardHomeTemplate } from '../templates/dashboard-home'

export const dashboardRoute = new Hono<{ Bindings: Bindings }>()

dashboardRoute.get('/', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.redirect('/login')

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

  return c.html(
    dashboardHomeTemplate({
      userName: user.name,
      userEmail: user.email,
      accountType,
      kycStatus: profile?.kyc_status ?? 'draft',
      stepsTotal: dataSteps.length,
      stepsDone,
      nextStep: nextStep ? { path: nextStep.path, label: nextStep.label } : null,
    })
  )
})
