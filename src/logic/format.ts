/** Swiss formatting: CHF 12'500, 09.12.2026, 50 %. Deterministic, independent of the browser locale. */

/** 12500 -> "12'500" (rounded to whole numbers unless decimals are given). */
export function formatNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '–'
  const negative = value < 0
  const fixed = Math.abs(value).toFixed(decimals)
  const [int, frac] = fixed.split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, "'")
  return `${negative ? '–' : ''}${grouped}${frac ? `.${frac}` : ''}`
}

/** 12500 -> "CHF 12'500" */
export function chf(value: number): string {
  return `CHF ${formatNumber(Math.round(value))}`
}

/** 12500 -> "CHF 12.5k" for chart axes */
export function chfShort(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `${formatNumber(value / 1_000_000, 1)}m`
  if (Math.abs(value) >= 1_000) return `${formatNumber(value / 1_000, 0)}k`
  return formatNumber(value)
}

/** 0.4992 -> "49.9%" ; 0.5 -> "50%" */
export function pct(value: number, decimals?: number): string {
  if (!Number.isFinite(value)) return '–'
  const p = value * 100
  const d = decimals ?? (Math.abs(p - Math.round(p)) < 0.05 ? 0 : 1)
  return `${formatNumber(p, d)}%`
}

/** ISO date "2026-12-09" or Date -> "09.12.2026" */
export function formatDate(input: string | Date | null | undefined): string {
  if (!input) return '–'
  const d = typeof input === 'string' ? parseIsoDate(input) : input
  if (!d || Number.isNaN(d.getTime())) return String(input)
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${dd}.${mm}.${d.getFullYear()}`
}

/** "09.12.2026, 14:05" */
export function formatDateTime(input: string | Date): string {
  const d = typeof input === 'string' ? new Date(input) : input
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${formatDate(d)}, ${hh}:${mi}`
}

/** Parses "2026-12-09" as a local date (not UTC) or full ISO timestamps. */
export function parseIsoDate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? null : d
}

/** Parses Swiss-formatted user input: "CHF 30'000", "30’000.–", "30000" -> 30000 */
export function parseSwissNumber(input: string): number | null {
  const cleaned = input
    .replace(/CHF/gi, '')
    .replace(/[’'`\s]/g, '')
    .replace(/\.–$/, '')
    .replace(/,(?=\d{3}\b)/g, '')
    .replace(/,/g, '.')
  if (cleaned === '') return null
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : null
}

/** Days from today to a date (negative if in the past). */
export function daysUntil(isoDate: string, from: Date = new Date()): number {
  const target = parseIsoDate(isoDate)
  if (!target) return NaN
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  return Math.round((target.getTime() - start.getTime()) / 86_400_000)
}

/** Simple "{placeholder}" template filling. Unknown placeholders stay visible. */
export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match))
}
