// ─────────────────────────────────────────────────────────────────────────────
// KYC / KYB step model + account-type-gated routing.
//
// Account Type is a HARD GATE: Individual accounts skip the "Business Details"
// step entirely, so the step count is dynamic (7 for individuals, 8 for
// businesses). Nothing hard-codes "of 8" — always derive from `visibleSteps`.
// ─────────────────────────────────────────────────────────────────────────────

export type AccountType = 'individual' | 'business'

export type KycStepKey =
  | 'account-representative' // 1. About You
  | 'verify-identity'        // 2. Verify Identity (KYC)
  | 'business-details'       // 3. Business Details (KYB — business only)
  | 'address-details'        // 4. Your Address
  | 'bank-account'           // 5. Payout Bank
  | 'secure-account'         // 6. Secure Account
  | 'documents'              // 7. Upload Docs
  | 'review'                 // 8. Review & Submit

export interface KycStep {
  key: KycStepKey
  path: string
  label: string
  /** column in kyc_profiles that records completion of this step */
  completeField: string
  /** only rendered when accountType === 'business' */
  businessOnly?: boolean
}

export const KYC_STEPS: KycStep[] = [
  { key: 'account-representative', path: '/kyc/account-representative', label: 'About You',        completeField: 'about_complete' },
  { key: 'verify-identity',       path: '/kyc/verify-identity',        label: 'Verify Identity',   completeField: 'identity_complete' },
  { key: 'business-details',      path: '/kyc/business-details',       label: 'Business Details',  completeField: 'business_complete', businessOnly: true },
  { key: 'address-details',       path: '/kyc/address-details',        label: 'Your Address',      completeField: 'address_complete' },
  { key: 'bank-account',          path: '/kyc/bank-account',           label: 'Payout Bank',       completeField: 'bank_complete' },
  { key: 'secure-account',        path: '/kyc/secure-account',         label: 'Secure Account',    completeField: 'secure_complete' },
  { key: 'documents',             path: '/kyc/documents',              label: 'Upload Docs',       completeField: 'docs_complete' },
  { key: 'review',                path: '/kyc/review',                 label: 'Review & Submit',   completeField: 'review_complete' },
]

/** Steps visible for the given account type. Individuals never see KYB. */
export function visibleSteps(accountType: AccountType | null): KycStep[] {
  return KYC_STEPS.filter((s) => !s.businessOnly || accountType === 'business')
}

/**
 * Position of `key` within the visible flow — the equivalent of a SET_STEP
 * dispatch that automatically skips step 3 for individuals.
 * `index` is 1-based; `total` is the dynamic step count (7 or 8).
 */
export function stepPosition(
  key: KycStepKey,
  accountType: AccountType | null
): { index: number; total: number } {
  const steps = visibleSteps(accountType)
  const i = steps.findIndex((s) => s.key === key)
  return { index: i < 0 ? 1 : i + 1, total: steps.length }
}

export function nextStep(key: KycStepKey, accountType: AccountType | null): KycStep | null {
  const steps = visibleSteps(accountType)
  const i = steps.findIndex((s) => s.key === key)
  return i >= 0 && i < steps.length - 1 ? steps[i + 1] : null
}

export function prevStep(key: KycStepKey, accountType: AccountType | null): KycStep | null {
  const steps = visibleSteps(accountType)
  const i = steps.findIndex((s) => s.key === key)
  return i > 0 ? steps[i - 1] : null
}

/** Documents required per account type (field → label). Drives step 7 + review. */
export const KYC_DOC_TYPES = [
  { field: 'id_front',      label: 'Government ID — Front',   businessOnly: false },
  { field: 'id_back',       label: 'Government ID — Back',    businessOnly: false },
  { field: 'proof_address', label: 'Proof of Address',       businessOnly: false },
  { field: 'selfie',        label: 'Selfie (liveness check)', businessOnly: false },
  { field: 'business_reg',  label: 'Business Registration',  businessOnly: true },
  { field: 'ein_letter',    label: 'EIN Verification Letter', businessOnly: true },
] as const

export function requiredDocs(accountType: AccountType | null) {
  return KYC_DOC_TYPES.filter((d) => !d.businessOnly || accountType === 'business')
}

export function normalizeAccountType(v: unknown): AccountType | null {
  return v === 'individual' || v === 'business' ? v : null
}

// ── DB row shapes ────────────────────────────────────────────────────────────

export interface KycProfile {
  account_type: AccountType | null
  first_name: string | null
  middle_name: string | null
  last_name: string | null
  suffix: string | null
  date_of_birth: string | null
  email: string | null
  mobile: string | null
  citizenship: string | null
  employment_status: string | null
  id_type: string | null
  id_number: string | null
  nationality: string | null
  occupation: string | null
  annual_income: string | null
  source_of_income: string | null
  account_purpose: string | null
  street1: string | null
  street2: string | null
  city: string | null
  state: string | null
  postal_code: string | null
  country: string | null
  two_fa_enabled: number
  backup_codes_saved: number
  security_question: string | null
  terms_accepted: number
  kyc_status: string
  submitted_at: string | null
  about_complete: number
  identity_complete: number
  business_complete: number
  address_complete: number
  bank_complete: number
  secure_complete: number
  docs_complete: number
  review_complete: number
}

export interface KybProfile {
  legal_business_name: string | null
  dba_name: string | null
  ein: string | null
  entity_type: string | null
  state_of_incorp: string | null
  business_website: string | null
  officer_name: string | null
  officer_title: string | null
  officer_ownership: number | null
}

export interface BeneficialOwner {
  id: string
  full_name: string
  title: string | null
  ownership: number | null
}

export interface KycBankAccount {
  bank_name: string | null
  account_type: string | null
  account_holder: string | null
  account_number: string | null
  routing_swift: string | null
  bank_address: string | null
}

export interface KycDocumentRow {
  doc_type: string
  r2_key: string
}

/**
 * A submitted application is locked: once the review step is submitted the
 * status leaves 'draft', after which no step may be edited or re-saved.
 */
export function isSubmitted(p: { kyc_status?: string | null } | null): boolean {
  return !!p && !!p.kyc_status && p.kyc_status !== 'draft'
}

/** Which step keys are complete, given a profile row (for the stepper). */
export function completedStepKeys(p: KycProfile | null): KycStepKey[] {
  if (!p) return []
  const keys: KycStepKey[] = []
  if (p.about_complete) keys.push('account-representative')
  if (p.identity_complete) keys.push('verify-identity')
  if (p.business_complete) keys.push('business-details')
  if (p.address_complete) keys.push('address-details')
  if (p.bank_complete) keys.push('bank-account')
  if (p.secure_complete) keys.push('secure-account')
  if (p.docs_complete) keys.push('documents')
  if (p.review_complete) keys.push('review')
  return keys
}
