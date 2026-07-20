const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

export function esc(s: string | null | undefined): string {
  return (s ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch])
}

export async function getCached<T>(key: string, ttlSeconds: number, fn: () => Promise<T>): Promise<T> {
  const cache = (caches as any).default
  const cacheKey = new Request(`https://cache.internal/${key}`)

  const cached = await cache.match(cacheKey)
  if (cached) {
    return cached.json() as Promise<T>
  }

  const data = await fn()

  await cache.put(cacheKey, new Response(JSON.stringify(data), {
    headers: { 'Cache-Control': `public, max-age=${ttlSeconds}` },
  }))

  return data
}
