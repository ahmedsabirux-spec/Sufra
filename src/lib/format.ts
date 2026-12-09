export const fmtNum = (n: number) => n.toLocaleString('en-US')

export function fmtDate(iso: string, today: string, opts: { short?: boolean } = {}) {
  const d = new Date(iso + 'T00:00:00')
  const t = new Date(today + 'T00:00:00')
  const diff = Math.round((d.getTime() - t.getTime()) / 86400000)
  const label = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  const rel = diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : diff === -1 ? 'Yesterday' : null
  if (opts.short) return rel ?? label
  return rel ? `${rel} · ${label}` : label
}

export function fmtTime(hhmm: string) {
  if (!hhmm) return '—'
  const [h, m] = hhmm.split(':').map(Number)
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}

export const fmtWindow = (a: string, b: string) => `${fmtTime(a)}–${fmtTime(b)}`

export function fmtAgo(iso: string) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 45) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} hr ago`
  const d = Math.round(h / 24)
  return `${d} day${d > 1 ? 's' : ''} ago`
}

export const plural = (n: number, one: string, many = one + 's') => `${fmtNum(n)} ${n === 1 ? one : many}`
export const unitFor = (mealType: string, n = 2) => (mealType === 'Dates & water' ? (n === 1 ? 'pack' : 'packs') : n === 1 ? 'meal' : 'meals')
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
