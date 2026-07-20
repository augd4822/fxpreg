export type Bindings = {
  DB: D1Database
  BUCKET: R2Bucket
  BREVO_API_KEY: string
  BREVO_FROM_EMAIL: string
  BREVO_FROM_NAME: string
  KV_SESSIONS: KVNamespace
  JWT_SECRET: string
  APP_URL: string
}

// ── JWT payload data ──────────────────
export interface JWTPayload {
  sub: string
  name: string
  email: string
  mobile: string
  role: string
  iat: number
  exp: number
}
