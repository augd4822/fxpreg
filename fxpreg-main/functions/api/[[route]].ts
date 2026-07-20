import { handle } from 'hono/cloudflare-pages'
import { app } from '../../src/index'

// Cloudflare Pages Function: everything under /api/* is handled by the Hono
// backend. Static React pages (the Next.js export) are served directly by
// Pages, so this function is scoped to the API surface only.
export const onRequest = handle(app)
