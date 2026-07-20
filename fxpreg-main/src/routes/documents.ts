// src/routes/documents.ts
import { Hono } from 'hono'
import type { Bindings } from '../lib/types'
import { requireAuth } from '../lib/auth'
import { documentsTemplate } from '../templates/documents'

export const documentsRoute = new Hono<{ Bindings: Bindings }>()

// ── Types ─────────────────────────────────────────────────────────────────────

interface MemberDocRow {
  id: string
  name: string
  nationalid: string
  profile_key: string
  identity_key: string
  bank_key: string
  docs_complete: number
}

// ── GET /documents ─────────────────────────────────────────────────────────────
documentsRoute.get('/', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.redirect('/login')

  const result = await c.env.DB
    .prepare(`
      SELECT id, name, nationalid, profile_key, identity_key, bank_key, docs_complete
      FROM family_members
      WHERE user_id = ?1
      ORDER BY created_at ASC
    `)
    .bind(user.userId)
    .all<MemberDocRow>()

  const members = result.results ?? []

  let totalDocs    = 0
  let uploadedDocs = 0

  const enriched = members.map((m) => {
    const docs = [
      { field: 'profile_key',  label: 'Profile Picture',      key: m.profile_key },
      { field: 'identity_key', label: 'National ID',          key: m.identity_key },
      { field: 'bank_key',     label: 'Bank Statement',       key: m.bank_key },
    ]

    docs.forEach((d) => {
      totalDocs++
      if (d.key) uploadedDocs++
    })

    return { ...m, docs }
  })

  return c.html(
    documentsTemplate({
      userName: user.name,
      userEmail: user.email,
      members: enriched,
      totalDocs,
      uploadedDocs,
    })
  )
})

// ── GET /documents/view?key=… ──────────────────────────────────────────────────
// Streams a private R2 object after verifying the key belongs to the user.
documentsRoute.get('/view', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.redirect('/login')

  const key = (c.req.query('key') ?? '').trim()

  // Security: the key must start with the user's own prefix
  if (!key || !key.startsWith(`users/${user.userId}/`)) {
    return new Response('Forbidden', { status: 403 })
  }

  const object = await c.env.BUCKET.get(key)
  if (!object) {
    return new Response('Document not found.', { status: 404 })
  }

  const contentType = object.httpMetadata?.contentType ?? 'application/octet-stream'
  const filename    = key.split('/').pop() ?? 'document'

  return new Response(object.body, {
    headers: {
      'Content-Type':        contentType,
      'Content-Disposition': `inline; filename="${filename}"`,
      'Cache-Control':       'private, max-age=300',
    },
  })
})
