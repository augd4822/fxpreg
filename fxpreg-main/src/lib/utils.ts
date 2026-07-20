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
