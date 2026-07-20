import { Hono } from 'hono'
import type { Bindings } from '../lib/types'
import { requireAuth } from '../lib/auth'
import { checkProfileComplete } from '../lib/db'
import { getCached } from '../lib/utils'
import { dashboardHomeTemplate } from '../templates/dashboard-home'

export const dashboardRoute = new Hono<{ Bindings: Bindings }>()

dashboardRoute.get('/', async (c) => {
  const user = await requireAuth(c, true)
  if (!user) return c.redirect('/login')

  const db = c.env.DB

  const [profileComplete, appStats] = await Promise.all([
    checkProfileComplete(c.env, user.userId),
    getCached(`dashboard:stats:${user.userId}`, 30, async () => {
      const result = await db
        .prepare(`
          SELECT
            COUNT(*) AS total,
            (SELECT status FROM appointments
             WHERE user_id = ?1
             ORDER BY created_at DESC LIMIT 1) AS last_status
          FROM appointments
          WHERE user_id = ?1
        `)
        .bind(user.userId)
        .first<{ total: number; last_status: string | null }>()
      return result ?? { total: 0, last_status: null }
    }),
  ])
  
  return c.html(
    dashboardHomeTemplate({
      userName: user.name,
      userEmail: user.email,
      profileComplete,
      totalApplications: appStats?.total ?? 0,
      lastStatus: appStats?.last_status ?? null,
    })
  )
})
