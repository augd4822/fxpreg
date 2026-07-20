import { Hono } from 'hono'
import type { Bindings } from '../lib/types'
import { requireAuth } from '../lib/auth'
import { familyInfoTemplate } from '../templates/family-info'
import { addMemberTemplate }  from '../templates/member'

export const familyInfoRoute = new Hono<{ Bindings: Bindings }>()
export const addMemberRoute  = new Hono<{ Bindings: Bindings }>()

export interface FamilyMember {
  id: string
  user_id: string
  name: string
  nationalid: string
  date_of_birth: string
  gender: string

  // Address
  street_address: string
  city: string
  state: string
  postal_code: string
  country: string

  // Bank (Payouts)
  bank_name: string
  account_number: string
  routing_number: string | null
  acc_holder_name: string

  // Documents
  profile_key: string
  bank_key: string
  identity_key: string

  // Section completion flags
  personal_complete: number
  address_complete: number
  bank_complete: number
  docs_complete: number
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /family-info  — member list
// ─────────────────────────────────────────────────────────────────────────────
familyInfoRoute.get('/', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.redirect('/login')

  const db = c.env.DB

  const membersResult = await db.prepare(`
      SELECT id, name, nationalid, date_of_birth, gender, personal_complete,
             address_complete, bank_complete, docs_complete
      FROM family_members
      WHERE user_id = ?
      ORDER BY created_at ASC
    `).bind(user.userId).all<{
      id: string
      name: string
      nationalid: string
      date_of_birth: string | null
      gender: string | null
      personal_complete: number
      address_complete: number
      bank_complete: number
      docs_complete: number
    }>()

  const members = membersResult.results ?? []

  let success: string | undefined
  if (c.req.query('saved') === '1')      success = 'Family member saved successfully.'
  if (c.req.query('deleted') === '1')    success = 'Family member removed.'

  return c.html(
    familyInfoTemplate({
      userName: user.name,
      userEmail: user.email,
      members,
      success,
    }),
  )
})

// ─────────────────────────────────────────────────────────────────────────────
// POST /family-info/delete
// ─────────────────────────────────────────────────────────────────────────────
familyInfoRoute.post('/delete', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.redirect('/login')

  const form     = await c.req.formData()
  const memberId = (form.get('member_id') as string ?? '').trim()

  await c.env.DB
    .prepare('DELETE FROM family_members WHERE id = ?1 AND user_id = ?2')
    .bind(memberId, user.userId)
    .run()

  return c.redirect('/family-info?deleted=1')
})

// ─────────────────────────────────────────────────────────────────────────────
// POST /family-info/save-personal  (AJAX → JSON)
// ─────────────────────────────────────────────────────────────────────────────
familyInfoRoute.post('/save-personal', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)

  let body: Record<string, unknown>
  try { body = await c.req.json() } catch { return c.json({ error: 'Invalid JSON' }, 400) }

  const memberId    = (body.member_id     as string ?? '').trim() || null
  const name        = (body.name          as string ?? '').trim()
  const nationalid  = (body.nationalid    as string ?? '').trim()
  const dateOfBirth = (body.date_of_birth as string ?? '').trim()
  const gender      = (body.gender        as string ?? '').trim()

  if (!name)        return c.json({ error: 'Full name is required.' }, 400)
  if (!nationalid)  return c.json({ error: 'National ID is required.' }, 400)
  if (!dateOfBirth) return c.json({ error: 'Date of birth is required.' }, 400)
  if (!gender)      return c.json({ error: 'Gender is required.' }, 400)

  const db = c.env.DB
  const existing = await db
    .prepare(`SELECT id FROM family_members WHERE user_id = ?1 AND nationalid = ?2 AND id != ?3`)
    .bind(user.userId, nationalid, memberId ?? '')
    .first()

  if (existing) {
    return c.json({ error: 'This member already exists in your family record.' }, 409)
  }

  const now = new Date().toISOString()

  // NOTE: address_complete is intentionally NOT touched here on update —
  // it should only ever be set by /save-address, otherwise re-saving
  // personal info on an already-complete member wipes out its address status.
  const updateResult = await db.prepare(`
    UPDATE family_members SET
      name=?1, nationalid=?2, date_of_birth=?3,
      gender=?4, personal_complete=1, updated_at=?5
    WHERE id=?6 AND user_id=?7
  `).bind(
    name, nationalid, dateOfBirth, gender, now,
    memberId, user.userId
  ).run()

  if (updateResult.meta.changes === 0) {
    const newId = crypto.randomUUID()
    await db.prepare(`
      INSERT INTO family_members
        (id, user_id, name, nationalid, date_of_birth, gender,
         personal_complete, address_complete, created_at, updated_at)
      VALUES (?1,?2,?3,?4,?5,?6,1,0,?7,?7)
    `).bind(
      newId, user.userId, name, nationalid, dateOfBirth, gender, now
    ).run()

    return c.json({ success: true, memberId: newId })
  }

  return c.json({ success: true, memberId })
})

// ─────────────────────────────────────────────────────────────────────────────
// POST /family-info/save-address  (AJAX → JSON)
// ─────────────────────────────────────────────────────────────────────────────
familyInfoRoute.post('/save-address', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)

  let body: Record<string, unknown>
  try { body = await c.req.json() } catch { return c.json({ error: 'Invalid JSON' }, 400) }

  const memberId   = (body.member_id   as string ?? '').trim()
  const street     = (body.street_address as string ?? '').trim()
  const city       = (body.city        as string ?? '').trim()
  const state      = (body.state       as string ?? '').trim()
  const postalCode = (body.postal_code as string ?? '').trim()
  const country    = (body.country     as string ?? '').trim()

  if (!memberId)   return c.json({ error: 'Member ID missing.' }, 400)
  if (!street)     return c.json({ error: 'Street address is required.' }, 400)
  if (!city)       return c.json({ error: 'City / Town is required.' }, 400)
  if (!state)      return c.json({ error: 'State / Province / Region is required.' }, 400)
  if (!postalCode) return c.json({ error: 'Postal / ZIP code is required.' }, 400)
  if (!country)    return c.json({ error: 'Country is required.' }, 400)

  const db = c.env.DB
  await db.prepare(`
    UPDATE family_members SET
      street_address=?1, city=?2, state=?3, postal_code=?4, country=?5,
      address_complete=1, updated_at=?6
    WHERE id=?7 AND user_id=?8
  `).bind(street, city, state, postalCode, country,
           new Date().toISOString(), memberId, user.userId).run()

  return c.json({ success: true, memberId })
})

// ─────────────────────────────────────────────────────────────────────────────
// POST /family-info/save-bank  (AJAX → JSON)
// ─────────────────────────────────────────────────────────────────────────────
familyInfoRoute.post('/save-bank', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)

  let body: Record<string, unknown>
  try { body = await c.req.json() } catch { return c.json({ error: 'Invalid JSON' }, 400) }

  const memberId          = (body.member_id            as string ?? '').trim()
  const bankName          = (body.bank_name             as string ?? '').trim()
  const accountNumber     = (body.account_number        as string ?? '').trim()
  const routingNumber     = (body.routing_number        as string ?? '').trim() || null
  const accountHolderName = (body.account_holder_name   as string ?? '').trim()

  if (!memberId)          return c.json({ error: 'Member ID missing.' }, 400)
  if (!bankName)          return c.json({ error: 'Bank name is required.' }, 400)
  if (!accountNumber)     return c.json({ error: 'Account number is required.' }, 400)
  if (!accountHolderName) return c.json({ error: 'Account holder name is required.' }, 400)

  const db = c.env.DB
  await db.prepare(`
    UPDATE family_members SET
      bank_name=?1, account_number=?2, routing_number=?3, acc_holder_name=?4,
      bank_complete=1, updated_at=?5
    WHERE id=?6 AND user_id=?7
  `).bind(
    bankName, accountNumber, routingNumber, accountHolderName,
    new Date().toISOString(), memberId, user.userId
  ).run()

  return c.json({ success: true, memberId })
})

// ─────────────────────────────────────────────────────────────────────────────
// POST /family-info/save-documents  (AJAX → JSON)
// ─────────────────────────────────────────────────────────────────────────────
familyInfoRoute.post('/save-documents', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)

  let body: Record<string, unknown>
  try { body = await c.req.json() } catch { return c.json({ error: 'Invalid JSON' }, 400) }

  const memberId    = (body.member_id     as string ?? '').trim()
  const profileKey  = (body.profile_key   as string ?? '').trim()
  const identityKey = (body.identity_key  as string ?? '').trim()
  const bankKey     = (body.bank_key      as string ?? '').trim()

  if (!memberId)     return c.json({ error: 'Member ID missing.' }, 400)
  if (!profileKey)   return c.json({ error: 'Profile Image upload is required.' }, 400)
  if (!identityKey)  return c.json({ error: 'National ID document upload is required.' }, 400)
  if (!bankKey)       return c.json({ error: 'Bank Statement upload is required.' }, 400)

  const db = c.env.DB
  const member = await db
    .prepare('SELECT id FROM family_members WHERE id=?1 AND user_id=?2 LIMIT 1')
    .bind(memberId, user.userId).first<{ id: string }>()

  if (!member) return c.json({ error: 'Member not found.' }, 404)

  await db.prepare(`
    UPDATE family_members SET
      profile_key=?1, identity_key=?2, bank_key=?3, docs_complete=1, updated_at=?4
    WHERE id=?5 AND user_id=?6
  `).bind(profileKey, identityKey, bankKey,
           new Date().toISOString(), memberId, user.userId).run()

  return c.json({ success: true, memberId })
})

// ─────────────────────────────────────────────────────────────────────────────
// GET /add-member  — add or edit a family member
// ─────────────────────────────────────────────────────────────────────────────
addMemberRoute.get('/', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.redirect('/login')

  const memberId = (c.req.query('id') ?? '').trim() || null
  const db       = c.env.DB

  const member = memberId
    ? await db.prepare(`
          SELECT id, user_id, name, nationalid, date_of_birth, gender,
                 street_address, city, state, postal_code, country,
                 bank_name, account_number, routing_number, acc_holder_name,
                 profile_key, bank_key, identity_key,
                 personal_complete, address_complete, bank_complete, docs_complete
          FROM family_members WHERE id=?1 AND user_id=?2 LIMIT 1
        `)
        .bind(memberId, user.userId)
        .first<FamilyMember>()
    : null

  return c.html(addMemberTemplate({
    userName: user.name,
    userEmail: user.email,
    member: member ?? null,
  }))
})
