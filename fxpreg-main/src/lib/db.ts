import type { Bindings } from './types'
import { getCached } from './utils'

export async function checkProfileComplete(
  env: Bindings,
  userId: string
): Promise<boolean> {
  const count = await getCached<number>(
    `user:complete:${userId}`, 60,
    async () => {
      const result = await env.DB
        .prepare(`
          SELECT COUNT(*) AS cnt FROM family_members
          WHERE user_id = ?1
            AND personal_complete = 1
            AND address_complete = 1
            AND bank_complete = 1
            AND docs_complete = 1
        `)
        .bind(userId)
        .first<{ cnt: number }>()
      return result?.cnt ?? 0
    }
  )
  return count > 0
}
