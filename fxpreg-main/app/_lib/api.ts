'use client'

import { useEffect, useState } from 'react'

export const API_BASE = '/api'

function field(obj: unknown, key: string): string | undefined {
  if (obj && typeof obj === 'object') {
    const v = (obj as Record<string, unknown>)[key]
    if (typeof v === 'string') return v
  }
  return undefined
}

export interface ApiState<T> {
  loading: boolean
  data: T | null
  error: string | null
}

/**
 * Load a protected portal endpoint. Handles the two navigation signals the API
 * uses: 401 (no session → login) and 409 `{ redirect }` (step gating, e.g. no
 * account type selected yet → send the user to the right step).
 */
export function usePortalData<T>(path: string): ApiState<T> {
  const [state, setState] = useState<ApiState<T>>({ loading: true, data: null, error: null })

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(API_BASE + path, { credentials: 'include', cache: 'no-store' })
        const data = await res.json().catch(() => ({}))
        if (cancelled) return
        if (res.status === 401) {
          window.location.href = '/login'
          return
        }
        const redirect = field(data, 'redirect')
        if (res.status === 409 && redirect) {
          window.location.href = redirect
          return
        }
        if (!res.ok) {
          setState({ loading: false, data: null, error: field(data, 'error') ?? 'Failed to load. Please try again.' })
          return
        }
        setState({ loading: false, data: data as T, error: null })
      } catch {
        if (!cancelled) setState({ loading: false, data: null, error: 'Network error. Please try again.' })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [path])

  return state
}

/** POST JSON to an API endpoint; throws with the server error message on failure. */
export async function postJSON<T = { success: boolean; next?: string }>(
  path: string,
  body: unknown
): Promise<T> {
  const res = await fetch(API_BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || (data as { success?: boolean }).success === false) {
    throw new Error((data as { error?: string }).error ?? 'Something went wrong. Please try again.')
  }
  return data as T
}

/**
 * Small helper for the KYC step forms: tracks the inline error + saving state
 * and, on a successful save, follows the server-provided `next` path.
 */
export function useSaver() {
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function run(fn: () => Promise<{ next?: string }>) {
    setError(null)
    setSaving(true)
    try {
      const j = await fn()
      if (j?.next) {
        window.location.href = j.next
        return
      }
      setSaving(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed. Please try again.')
      setSaving(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return { error, saving, run, setError }
}

/** Upload a single KYC document to R2 via the API. Returns the stored key. */
export async function uploadDocument(field: string, file: File): Promise<string> {
  const form = new FormData()
  form.append('file', file)
  form.append('field', field)
  const res = await fetch(`${API_BASE}/upload`, { method: 'POST', credentials: 'include', body: form })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !(data as { success?: boolean }).success) {
    throw new Error((data as { error?: string }).error ?? 'Upload failed.')
  }
  return (data as { key: string }).key
}
