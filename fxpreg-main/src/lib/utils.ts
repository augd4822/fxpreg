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

export async function sha256(message: string) {
  const enc = new TextEncoder();
  const data = enc.encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', toArrayBuffer(data));
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2,'0'))
    .join('');
}

function toArrayBuffer(u8: Uint8Array): ArrayBuffer {
  return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer;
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
