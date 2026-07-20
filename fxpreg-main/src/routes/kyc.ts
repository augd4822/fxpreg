import { Hono } from 'hono'
import type { Context } from 'hono'
import type { Bindings } from '../lib/types'
import { requireAuth, type SessionUser } from '../lib/auth'
import { hashPassword } from '../lib/crypto'
import {
  nextStep,
  normalizeAccountType,
  completedStepKeys,
  isSubmitted,
  requiredDocs,
  type AccountType,
  type KycStepKey,
  type KycProfile,
  type KybProfile,
  type BeneficialOwner,
  type KycBankAccount,
  type KycDocumentRow,
} from '../lib/kyc'
import {
  aboutTemplate,
  identityTemplate,
  businessTemplate,
  addressTemplate,
  bankTemplate,
  secureTemplate,
  documentsTemplate,
  reviewTemplate,
} from '../templates/kyc'

export const kycRoute = new Hono<{ Bindings: Bindings }>()

// ── DB helpers ────────────────────────────────────────────────────────────────

async function getProfile(c: Context<{ Bindings: Bindings }>, userId: string): Promise<KycProfile | null> {
  return c.env.DB.prepare('SELECT * FROM kyc_profiles WHERE user_id = ?1 LIMIT 1')
    .bind(userId)
    .first<KycProfile>()
}

async function ensureRow(c: Context<{ Bindings: Bindings }>, userId: string): Promise<void> {
  await c.env.DB.prepare('INSERT OR IGNORE INTO kyc_profiles (user_id) VALUES (?1)').bind(userId).run()
}

function str(body: Record<string, unknown>, key: string): string {
  return ((body[key] as string) ?? '').trim()
}

async function readJson(c: Context<{ Bindings: Bindings }>): Promise<Record<string, unknown> | null> {
  try {
    return (await c.req.json()) as Record<string, unknown>
  } catch {
    return null
  }
}

function nextPath(key: KycStepKey, accountType: AccountType | null): string {
  return nextStep(key, accountType)?.path ?? '/dashboard'
}

const LOCKED_MSG = 'Your application has been submitted and can no longer be edited.'

// Guard: require a session + account type set (for every step after "About You").
async function gate(
  c: Context<{ Bindings: Bindings }>
): Promise<{ user: SessionUser; profile: KycProfile | null; accountType: AccountType | null } | null> {
  const user = await requireAuth(c, true)
  if (!user) return null
  const profile = await getProfile(c, user.userId)
  return { user, profile, accountType: normalizeAccountType(profile?.account_type) }
}

// ── Root ──────────────────────────────────────────────────────────────────────

kycRoute.get('/', (c) => c.redirect('/kyc/account-representative'))

// ── 1. About You ────────────────────────────────────────────────────────────

kycRoute.get('/account-representative', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.redirect('/login')
  const profile = await getProfile(c, user.userId)
  return c.html(
    aboutTemplate({
      user: { name: user.name, email: user.email },
      accountType: normalizeAccountType(profile?.account_type),
      data: profile,
      doneKeys: completedStepKeys(profile),
      locked: isSubmitted(profile),
    })
  )
})

kycRoute.post('/account-representative/save', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)
  if (isSubmitted(await getProfile(c, user.userId))) return c.json({ error: LOCKED_MSG }, 403)
  const body = await readJson(c)
  if (!body) return c.json({ error: 'Invalid request.' }, 400)

  const accountType = normalizeAccountType(str(body, 'account_type'))
  const firstName = str(body, 'first_name')
  const lastName = str(body, 'last_name')
  const dob = str(body, 'date_of_birth')
  const email = str(body, 'email').toLowerCase()
  const mobile = str(body, 'mobile')
  const citizenship = str(body, 'citizenship')
  const employment = str(body, 'employment_status')

  if (!accountType) return c.json({ error: 'Please select an account type.' }, 400)
  if (!firstName || !lastName) return c.json({ error: 'First and last name are required.' }, 400)
  if (!dob) return c.json({ error: 'Date of birth is required.' }, 400)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return c.json({ error: 'A valid email is required.' }, 400)
  if (!mobile) return c.json({ error: 'Mobile number is required.' }, 400)
  if (!citizenship) return c.json({ error: 'Country of citizenship is required.' }, 400)
  if (!employment) return c.json({ error: 'Employment status is required.' }, 400)

  const age = (Date.now() - new Date(dob).getTime()) / (365.25 * 24 * 3600 * 1000)
  if (!(age >= 18)) return c.json({ error: 'You must be at least 18 years old.' }, 400)

  await ensureRow(c, user.userId)
  await c.env.DB.prepare(
    `UPDATE kyc_profiles SET
       account_type=?1, first_name=?2, middle_name=?3, last_name=?4, suffix=?5,
       date_of_birth=?6, email=?7, mobile=?8, citizenship=?9, employment_status=?10,
       about_complete=1, updated_at=datetime('now')
     WHERE user_id=?11`
  )
    .bind(
      accountType, firstName, str(body, 'middle_name'), lastName, str(body, 'suffix'),
      dob, email, mobile, citizenship, employment, user.userId
    )
    .run()

  return c.json({ success: true, next: nextPath('account-representative', accountType) })
})

// ── 2. Verify Identity ────────────────────────────────────────────────────────

kycRoute.get('/verify-identity', async (c) => {
  const g = await gate(c)
  if (!g) return c.redirect('/login')
  if (!g.accountType) return c.redirect('/kyc/account-representative')
  return c.html(
    identityTemplate({
      user: { name: g.user.name, email: g.user.email },
      accountType: g.accountType,
      data: g.profile,
      doneKeys: completedStepKeys(g.profile),
      locked: isSubmitted(g.profile),
    })
  )
})

kycRoute.post('/verify-identity/save', async (c) => {
  const g = await gate(c)
  if (!g) return c.json({ error: 'Unauthorized' }, 401)
  if (isSubmitted(g.profile)) return c.json({ error: LOCKED_MSG }, 403)
  if (!g.accountType) return c.json({ error: 'Select an account type first.' }, 400)
  const body = await readJson(c)
  if (!body) return c.json({ error: 'Invalid request.' }, 400)

  const idType = str(body, 'id_type')
  const idNumber = str(body, 'id_number')
  const nationality = str(body, 'nationality')
  const occupation = str(body, 'occupation')
  const income = str(body, 'annual_income')
  const source = str(body, 'source_of_income')
  const purpose = str(body, 'account_purpose')

  if (!idType || !idNumber) return c.json({ error: 'ID type and number are required.' }, 400)
  if (!nationality) return c.json({ error: 'Nationality is required.' }, 400)
  if (!occupation) return c.json({ error: 'Occupation is required.' }, 400)
  if (!income || !source || !purpose) return c.json({ error: 'Income, source and account purpose are required.' }, 400)

  await c.env.DB.prepare(
    `UPDATE kyc_profiles SET
       id_type=?1, id_number=?2, nationality=?3, occupation=?4,
       annual_income=?5, source_of_income=?6, account_purpose=?7,
       identity_complete=1, updated_at=datetime('now')
     WHERE user_id=?8`
  )
    .bind(idType, idNumber, nationality, occupation, income, source, purpose, g.user.userId)
    .run()

  return c.json({ success: true, next: nextPath('verify-identity', g.accountType) })
})

// ── 3. Business Details (business only) ────────────────────────────────────────

kycRoute.get('/business-details', async (c) => {
  const g = await gate(c)
  if (!g) return c.redirect('/login')
  if (!g.accountType) return c.redirect('/kyc/account-representative')
  if (g.accountType !== 'business') return c.redirect(nextPath('business-details', g.accountType))

  const [kyb, owners] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM kyb_profiles WHERE user_id = ?1 LIMIT 1').bind(g.user.userId).first<KybProfile>(),
    c.env.DB.prepare('SELECT id, full_name, title, ownership FROM beneficial_owners WHERE user_id = ?1 ORDER BY created_at ASC')
      .bind(g.user.userId).all<BeneficialOwner>(),
  ])

  return c.html(
    businessTemplate({
      user: { name: g.user.name, email: g.user.email },
      accountType: g.accountType,
      data: { kyb, owners: owners.results ?? [] },
      doneKeys: completedStepKeys(g.profile),
      locked: isSubmitted(g.profile),
    })
  )
})

kycRoute.post('/business-details/save', async (c) => {
  const g = await gate(c)
  if (!g) return c.json({ error: 'Unauthorized' }, 401)
  if (isSubmitted(g.profile)) return c.json({ error: LOCKED_MSG }, 403)
  if (g.accountType !== 'business') return c.json({ error: 'Business accounts only.' }, 400)
  const body = await readJson(c)
  if (!body) return c.json({ error: 'Invalid request.' }, 400)

  const legalName = str(body, 'legal_business_name')
  const ein = str(body, 'ein')
  const entityType = str(body, 'entity_type')
  const stateOfIncorp = str(body, 'state_of_incorp')

  if (!legalName) return c.json({ error: 'Legal business name is required.' }, 400)
  if (!ein) return c.json({ error: 'EIN is required.' }, 400)
  if (!entityType) return c.json({ error: 'Entity type is required.' }, 400)
  if (!stateOfIncorp) return c.json({ error: 'State of incorporation is required.' }, 400)

  const officerOwnership = parseFloat(str(body, 'officer_ownership'))
  const db = c.env.DB

  await db.prepare(
    `INSERT INTO kyb_profiles
       (user_id, legal_business_name, dba_name, ein, entity_type, state_of_incorp,
        business_website, officer_name, officer_title, officer_ownership)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)
     ON CONFLICT(user_id) DO UPDATE SET
       legal_business_name=?2, dba_name=?3, ein=?4, entity_type=?5, state_of_incorp=?6,
       business_website=?7, officer_name=?8, officer_title=?9, officer_ownership=?10,
       updated_at=datetime('now')`
  )
    .bind(
      g.user.userId, legalName, str(body, 'dba_name'), ein, entityType, stateOfIncorp,
      str(body, 'business_website'), str(body, 'officer_name'), str(body, 'officer_title'),
      Number.isFinite(officerOwnership) ? officerOwnership : null
    )
    .run()

  // Replace beneficial owners with the submitted set.
  const owners = Array.isArray(body.owners) ? (body.owners as Record<string, unknown>[]) : []
  await db.prepare('DELETE FROM beneficial_owners WHERE user_id = ?1').bind(g.user.userId).run()
  for (const o of owners) {
    const name = ((o.full_name as string) ?? '').trim()
    if (!name) continue
    const own = parseFloat(((o.ownership as string) ?? '').trim())
    await db.prepare('INSERT INTO beneficial_owners (user_id, full_name, title, ownership) VALUES (?1,?2,?3,?4)')
      .bind(g.user.userId, name, ((o.title as string) ?? '').trim(), Number.isFinite(own) ? own : null)
      .run()
  }

  await db.prepare("UPDATE kyc_profiles SET business_complete=1, updated_at=datetime('now') WHERE user_id=?1")
    .bind(g.user.userId).run()

  return c.json({ success: true, next: nextPath('business-details', g.accountType) })
})

// ── 4. Your Address ────────────────────────────────────────────────────────────

kycRoute.get('/address-details', async (c) => {
  const g = await gate(c)
  if (!g) return c.redirect('/login')
  if (!g.accountType) return c.redirect('/kyc/account-representative')
  return c.html(
    addressTemplate({
      user: { name: g.user.name, email: g.user.email },
      accountType: g.accountType,
      data: g.profile,
      doneKeys: completedStepKeys(g.profile),
      locked: isSubmitted(g.profile),
    })
  )
})

kycRoute.post('/address-details/save', async (c) => {
  const g = await gate(c)
  if (!g) return c.json({ error: 'Unauthorized' }, 401)
  if (isSubmitted(g.profile)) return c.json({ error: LOCKED_MSG }, 403)
  if (!g.accountType) return c.json({ error: 'Select an account type first.' }, 400)
  const body = await readJson(c)
  if (!body) return c.json({ error: 'Invalid request.' }, 400)

  const street1 = str(body, 'street1')
  const city = str(body, 'city')
  const state = str(body, 'state')
  const postal = str(body, 'postal_code')
  const country = str(body, 'country')

  if (!street1) return c.json({ error: 'Street address is required.' }, 400)
  if (!city) return c.json({ error: 'City is required.' }, 400)
  if (!state) return c.json({ error: 'State / Province is required.' }, 400)
  if (!postal) return c.json({ error: 'ZIP / Postal code is required.' }, 400)
  if (!country) return c.json({ error: 'Country is required.' }, 400)

  await c.env.DB.prepare(
    `UPDATE kyc_profiles SET
       street1=?1, street2=?2, city=?3, state=?4, postal_code=?5, country=?6,
       address_complete=1, updated_at=datetime('now')
     WHERE user_id=?7`
  )
    .bind(street1, str(body, 'street2'), city, state, postal, country, g.user.userId)
    .run()

  return c.json({ success: true, next: nextPath('address-details', g.accountType) })
})

// ── 5. Payout Bank ──────────────────────────────────────────────────────────────

kycRoute.get('/bank-account', async (c) => {
  const g = await gate(c)
  if (!g) return c.redirect('/login')
  if (!g.accountType) return c.redirect('/kyc/account-representative')
  const bank = await c.env.DB.prepare('SELECT * FROM kyc_bank_accounts WHERE user_id = ?1 LIMIT 1')
    .bind(g.user.userId).first<KycBankAccount>()
  return c.html(
    bankTemplate({
      user: { name: g.user.name, email: g.user.email },
      accountType: g.accountType,
      data: bank,
      doneKeys: completedStepKeys(g.profile),
      locked: isSubmitted(g.profile),
    })
  )
})

kycRoute.post('/bank-account/save', async (c) => {
  const g = await gate(c)
  if (!g) return c.json({ error: 'Unauthorized' }, 401)
  if (isSubmitted(g.profile)) return c.json({ error: LOCKED_MSG }, 403)
  if (!g.accountType) return c.json({ error: 'Select an account type first.' }, 400)
  const body = await readJson(c)
  if (!body) return c.json({ error: 'Invalid request.' }, 400)

  const bankName = str(body, 'bank_name')
  const acctType = str(body, 'account_type')
  const holder = str(body, 'account_holder')
  const acctNumber = str(body, 'account_number')
  const routing = str(body, 'routing_swift')

  if (!bankName) return c.json({ error: 'Bank name is required.' }, 400)
  if (!acctType) return c.json({ error: 'Account type is required.' }, 400)
  if (!holder) return c.json({ error: 'Account holder name is required.' }, 400)
  if (!acctNumber) return c.json({ error: 'Account number is required.' }, 400)
  if (!routing) return c.json({ error: 'Routing / SWIFT-BIC / IBAN is required.' }, 400)

  await c.env.DB.prepare(
    `INSERT INTO kyc_bank_accounts
       (user_id, bank_name, account_type, account_holder, account_number, routing_swift, bank_address)
     VALUES (?1,?2,?3,?4,?5,?6,?7)
     ON CONFLICT(user_id) DO UPDATE SET
       bank_name=?2, account_type=?3, account_holder=?4, account_number=?5,
       routing_swift=?6, bank_address=?7, updated_at=datetime('now')`
  )
    .bind(g.user.userId, bankName, acctType, holder, acctNumber, routing, str(body, 'bank_address'))
    .run()

  await c.env.DB.prepare("UPDATE kyc_profiles SET bank_complete=1, updated_at=datetime('now') WHERE user_id=?1")
    .bind(g.user.userId).run()

  return c.json({ success: true, next: nextPath('bank-account', g.accountType) })
})

// ── 6. Secure Account ────────────────────────────────────────────────────────

kycRoute.get('/secure-account', async (c) => {
  const g = await gate(c)
  if (!g) return c.redirect('/login')
  if (!g.accountType) return c.redirect('/kyc/account-representative')
  return c.html(
    secureTemplate({
      user: { name: g.user.name, email: g.user.email },
      accountType: g.accountType,
      data: g.profile,
      doneKeys: completedStepKeys(g.profile),
      locked: isSubmitted(g.profile),
    })
  )
})

kycRoute.post('/secure-account/save', async (c) => {
  const g = await gate(c)
  if (!g) return c.json({ error: 'Unauthorized' }, 401)
  if (isSubmitted(g.profile)) return c.json({ error: LOCKED_MSG }, 403)
  if (!g.accountType) return c.json({ error: 'Select an account type first.' }, 400)
  const body = await readJson(c)
  if (!body) return c.json({ error: 'Invalid request.' }, 400)

  const question = str(body, 'security_question')
  const answer = str(body, 'security_answer')
  if (!question) return c.json({ error: 'Security question is required.' }, 400)
  if (!answer) return c.json({ error: 'Security answer is required.' }, 400)

  const twoFa = body.two_fa_enabled ? 1 : 0
  const backup = body.backup_codes_saved ? 1 : 0
  const answerHash = await hashPassword(answer.toLowerCase())

  await c.env.DB.prepare(
    `UPDATE kyc_profiles SET
       two_fa_enabled=?1, backup_codes_saved=?2, security_question=?3, security_answer=?4,
       secure_complete=1, updated_at=datetime('now')
     WHERE user_id=?5`
  )
    .bind(twoFa, backup, question, answerHash, g.user.userId)
    .run()

  return c.json({ success: true, next: nextPath('secure-account', g.accountType) })
})

// ── 7. Upload Docs ────────────────────────────────────────────────────────────

kycRoute.get('/documents', async (c) => {
  const g = await gate(c)
  if (!g) return c.redirect('/login')
  if (!g.accountType) return c.redirect('/kyc/account-representative')

  const rows = await c.env.DB.prepare('SELECT doc_type, r2_key FROM kyc_documents WHERE user_id = ?1')
    .bind(g.user.userId).all<KycDocumentRow>()
  const keys: Record<string, string> = {}
  for (const r of rows.results ?? []) keys[r.doc_type] = r.r2_key

  return c.html(
    documentsTemplate({
      user: { name: g.user.name, email: g.user.email },
      accountType: g.accountType,
      data: { keys },
      doneKeys: completedStepKeys(g.profile),
      locked: isSubmitted(g.profile),
    })
  )
})

kycRoute.post('/documents/save', async (c) => {
  const g = await gate(c)
  if (!g) return c.json({ error: 'Unauthorized' }, 401)
  if (isSubmitted(g.profile)) return c.json({ error: LOCKED_MSG }, 403)
  if (!g.accountType) return c.json({ error: 'Select an account type first.' }, 400)
  const body = await readJson(c)
  if (!body) return c.json({ error: 'Invalid request.' }, 400)

  const keys = (body.keys as Record<string, unknown>) ?? {}
  const required = requiredDocs(g.accountType)

  for (const d of required) {
    if (d.businessOnly) continue
    const k = ((keys[d.field] as string) ?? '').trim()
    if (!k) return c.json({ error: `${d.label} is required.` }, 400)
  }

  const db = c.env.DB
  for (const d of required) {
    const k = ((keys[d.field] as string) ?? '').trim()
    if (!k) continue
    await db.prepare(
      `INSERT INTO kyc_documents (user_id, doc_type, r2_key) VALUES (?1,?2,?3)
       ON CONFLICT(user_id, doc_type) DO UPDATE SET r2_key=?3`
    )
      .bind(g.user.userId, d.field, k)
      .run()
  }

  await db.prepare("UPDATE kyc_profiles SET docs_complete=1, updated_at=datetime('now') WHERE user_id=?1")
    .bind(g.user.userId).run()

  return c.json({ success: true, next: nextPath('documents', g.accountType) })
})

// ── 8. Review & Submit ────────────────────────────────────────────────────────

kycRoute.get('/review', async (c) => {
  const g = await gate(c)
  if (!g) return c.redirect('/login')
  if (!g.accountType || !g.profile) return c.redirect('/kyc/account-representative')

  const [kyb, owners, bank, docs] = await Promise.all([
    g.accountType === 'business'
      ? c.env.DB.prepare('SELECT * FROM kyb_profiles WHERE user_id = ?1 LIMIT 1').bind(g.user.userId).first<KybProfile>()
      : Promise.resolve(null),
    g.accountType === 'business'
      ? c.env.DB.prepare('SELECT id, full_name, title, ownership FROM beneficial_owners WHERE user_id = ?1')
          .bind(g.user.userId).all<BeneficialOwner>()
      : Promise.resolve({ results: [] as BeneficialOwner[] }),
    c.env.DB.prepare('SELECT * FROM kyc_bank_accounts WHERE user_id = ?1 LIMIT 1').bind(g.user.userId).first<KycBankAccount>(),
    c.env.DB.prepare('SELECT doc_type, r2_key FROM kyc_documents WHERE user_id = ?1').bind(g.user.userId).all<KycDocumentRow>(),
  ])

  return c.html(
    reviewTemplate({
      user: { name: g.user.name, email: g.user.email },
      accountType: g.accountType,
      data: {
        profile: g.profile,
        kyb: kyb ?? null,
        owners: owners.results ?? [],
        bank: bank ?? null,
        docTypes: (docs.results ?? []).map((d) => d.doc_type),
      },
      doneKeys: completedStepKeys(g.profile),
      locked: isSubmitted(g.profile),
    })
  )
})

kycRoute.post('/review/submit', async (c) => {
  const g = await gate(c)
  if (!g) return c.json({ error: 'Unauthorized' }, 401)
  if (isSubmitted(g.profile)) return c.json({ error: LOCKED_MSG }, 403)
  if (!g.accountType || !g.profile) return c.json({ error: 'Complete the earlier steps first.' }, 400)

  const p = g.profile
  const missing: string[] = []
  if (!p.about_complete) missing.push('About You')
  if (!p.identity_complete) missing.push('Verify Identity')
  if (g.accountType === 'business' && !p.business_complete) missing.push('Business Details')
  if (!p.address_complete) missing.push('Your Address')
  if (!p.bank_complete) missing.push('Payout Bank')
  if (!p.secure_complete) missing.push('Secure Account')
  if (!p.docs_complete) missing.push('Upload Docs')
  if (missing.length) return c.json({ error: `Please complete: ${missing.join(', ')}.` }, 400)

  await c.env.DB.prepare(
    `UPDATE kyc_profiles SET
       terms_accepted=1, review_complete=1, kyc_status='pending',
       submitted_at=datetime('now'), updated_at=datetime('now')
     WHERE user_id=?1`
  ).bind(g.user.userId).run()

  await c.env.DB.prepare('UPDATE users SET submitted=1, updated_at=datetime(\'now\') WHERE id=?1')
    .bind(g.user.userId).run()

  return c.json({ success: true, next: '/dashboard' })
})
