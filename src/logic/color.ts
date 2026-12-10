/**
 * Colour helpers for the branded risk report.
 * Readability guard: a brand colour is used for text only if it reaches WCAG AA (4.5:1) on white.
 * Lighter brand colours are kept for lines and fills; text gets an automatically darkened version.
 */
import type { Branding } from '../types'

export const WHITE = '#FFFFFF'
export const NAVY = '#16223F'
/** WCAG AA for normal text */
export const AA_CONTRAST = 4.5

export function isHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim())
}

/** "#3f72b5" / "3F72B5" / "#36b" -> "#3F72B5"; null if not a colour. */
export function normalizeHex(value: string): string | null {
  let v = value.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(v)) v = v.split('').map((c) => c + c).join('')
  return /^[0-9a-fA-F]{6}$/.test(v) ? `#${v.toUpperCase()}` : null
}

function rgb(hex: string): [number, number, number] {
  const v = (normalizeHex(hex) ?? NAVY).slice(1)
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)) as [number, number, number]
}

function toHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, '0')).join('').toUpperCase()}`
}

/** WCAG relative luminance */
function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two colours (1 to 21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Mix colour a into b: share 0 = b, 1 = a. */
export function mix(a: string, b: string, share: number): string {
  const ca = rgb(a)
  const cb = rgb(b)
  return toHex([0, 1, 2].map((i) => ca[i] * share + cb[i] * (1 - share)) as [number, number, number])
}

/** Darkens a colour step by step until it reaches 4.5:1 on white. Returns the colour itself if it already does. */
export function readableOnWhite(hex: string): string {
  if (contrastRatio(hex, WHITE) >= AA_CONTRAST) return normalizeHex(hex) ?? NAVY
  for (let share = 0.95; share > 0.2; share -= 0.025) {
    const darker = mix(hex, '#000000', share)
    if (contrastRatio(darker, WHITE) >= AA_CONTRAST) return darker
  }
  return NAVY
}

/** All colours the report needs, derived from the two brand colours. */
export interface ReportTheme {
  primary: string
  secondary: string
  /** Headings and brand text: primary, or a darkened primary if it is too light. */
  ink: string
  /** Small labels: secondary, or a darkened secondary if it is too light. */
  accentInk: string
  /** Text on primary fills: white or navy, whichever is readable. */
  onPrimary: string
  /** Light fill for tiles and panels. */
  tint: string
  primaryContrast: number
  secondaryContrast: number
  primaryGuarded: boolean
  secondaryGuarded: boolean
}

export function reportTheme(b: Pick<Branding, 'primaryColor' | 'secondaryColor'>): ReportTheme {
  const primary = normalizeHex(b.primaryColor) ?? NAVY
  const secondary = normalizeHex(b.secondaryColor) ?? primary
  const primaryContrast = contrastRatio(primary, WHITE)
  const secondaryContrast = contrastRatio(secondary, WHITE)
  const onPrimary =
    contrastRatio(WHITE, primary) >= AA_CONTRAST ? WHITE : contrastRatio(NAVY, primary) >= AA_CONTRAST ? NAVY : '#000000'
  return {
    primary,
    secondary,
    ink: readableOnWhite(primary),
    accentInk: readableOnWhite(secondary),
    onPrimary,
    tint: mix(secondary, WHITE, 0.16),
    primaryContrast,
    secondaryContrast,
    primaryGuarded: primaryContrast < AA_CONTRAST,
    secondaryGuarded: secondaryContrast < AA_CONTRAST,
  }
}
