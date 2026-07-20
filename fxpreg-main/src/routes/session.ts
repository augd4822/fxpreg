import { Hono } from 'hono'
import type { Bindings } from '../lib/types'
import { requireAuth } from '../lib/auth'

export const sessionRoute = new Hono<{ Bindings: Bindings }>()

// GET /api/session — lightweight auth probe used by the root redirect page.
sessionRoute.get('/', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.json({ authenticated: false }, 401)
  return c.json({
    authenticated: true,
    user: { name: user.name, email: user.email },
  })
})
