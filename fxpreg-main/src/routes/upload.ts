import { Hono } from 'hono'
import type { Bindings } from '../lib/types'
import { requireAuth } from '../lib/auth'
import { KYC_DOC_TYPES } from '../lib/kyc'

export const uploadRoute = new Hono<{ Bindings: Bindings }>()

const ALLOWED_TYPES = ['image/webp']
const MAX_SIZE = 2 * 1024 * 1024 // 2MB
const ALLOWED_FIELDS = new Set<string>(KYC_DOC_TYPES.map((d) => d.field))

uploadRoute.post('/', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.json({ error: 'Unauthorized' }, 401)

  // Parse form data
  const formData = await c.req.formData()
  const file = formData.get('file') as File | null
  const field = (formData.get('field') as string | null)?.trim()

  // Validations
  if (!file || file.size === 0) return c.json({ error: 'No file provided' }, 400)
  if (!field) return c.json({ error: 'Field is required' }, 400)
  if (!ALLOWED_FIELDS.has(field)) return c.json({ error: 'Unknown document field' }, 400)
  if (!ALLOWED_TYPES.includes(file.type)) return c.json({ error: 'Only .webp images are allowed' }, 400)
  if (file.size > MAX_SIZE) return c.json({ error: 'File too large. Max 2MB.' }, 400)

  // Key is derived entirely from validated inputs — the client-supplied file
  // name (and its extension) is never trusted.
  const key = `users/${user.userId}/${field}/${crypto.randomUUID()}.webp`

  await c.env.BUCKET.put(key, file.stream(), {
    httpMetadata: { contentType: file.type },
  })

  return c.json({ success: true, key })
})
