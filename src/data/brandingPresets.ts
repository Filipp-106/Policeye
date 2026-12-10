/**
 * Report branding: Policeye default, the demo preset for Holzbau Brunner GmbH,
 * the fonts a client can choose and the recipients for the "Prepared for" line.
 * All company details are fictitious.
 */
import brunnerLogoSvg from '../assets/holzbau-brunner-logo.svg?raw'
import type { Branding, RecipientId, ReportFontId } from '../types'
import { company } from './index'

export interface ReportFont {
  id: ReportFontId
  label: string
  /** CSS font-family */
  family: string
  /** Google Fonts "family=" parameter */
  google: string
}

export const REPORT_FONTS: ReportFont[] = [
  { id: 'dmSans', label: 'DM Sans', family: '"DM Sans", ui-sans-serif, system-ui, sans-serif', google: 'DM+Sans:wght@400;500;600;700' },
  { id: 'inter', label: 'Inter', family: '"Inter", ui-sans-serif, system-ui, sans-serif', google: 'Inter:wght@400;500;600;700' },
  { id: 'lato', label: 'Lato', family: '"Lato", ui-sans-serif, system-ui, sans-serif', google: 'Lato:wght@400;700' },
  { id: 'sourceSerif', label: 'Source Serif', family: '"Source Serif 4", Georgia, serif', google: 'Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700' },
  { id: 'merriweather', label: 'Merriweather', family: '"Merriweather", Georgia, serif', google: 'Merriweather:wght@400;700' },
]

/** Handwriting font for typed signatures. */
export const SIGNATURE_FONT = { family: '"Caveat", "Segoe Script", cursive', google: 'Caveat:wght@500' }

export function reportFont(id: ReportFontId): ReportFont {
  return REPORT_FONTS.find((f) => f.id === id) ?? REPORT_FONTS[0]
}

/** Loads a Google font once, only when the report needs it (keeps the rest of the app light). */
export function loadGoogleFont(google: string) {
  try {
    const id = `gf-${google.replace(/[^a-zA-Z0-9]/g, '')}`
    if (document.getElementById(id)) return
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = `https://fonts.googleapis.com/css2?family=${google}&display=swap`
    document.head.appendChild(link)
  } catch {
    // Offline or blocked: the report falls back to the next font in the stack.
  }
}

export const RECIPIENTS: Array<{ id: RecipientId; label: string }> = [
  { id: 'board', label: 'Board of directors' },
  { id: 'bank', label: 'Bank / lender' },
  { id: 'insurer', label: 'Insurer' },
  { id: 'auditor', label: 'Auditor' },
  { id: 'customer', label: 'Customer / tender' },
]

export function recipientLabel(id: RecipientId): string {
  return RECIPIENTS.find((r) => r.id === id)?.label ?? RECIPIENTS[0].label
}

/** Policeye design: navy and accent blue, DM Sans, Policeye wordmark instead of a client logo. */
export const POLICEYE_DEFAULT_BRANDING: Branding = {
  companyName: company.name,
  address: `${company.city} ${company.canton}`,
  logoDataUrl: null,
  primaryColor: '#16223F',
  secondaryColor: '#3F72B5',
  font: 'dmSans',
  footerText: '',
}

const svgDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

/** Demo preset: Holzbau Brunner's own (fictitious) corporate design. The wood colour is deliberately light to show the readability guard. */
export const BRUNNER_PRESET: Branding = {
  companyName: company.name,
  address: 'Sägereistrasse 14\n8400 Winterthur',
  logoDataUrl: svgDataUrl(brunnerLogoSvg),
  primaryColor: '#23432F',
  secondaryColor: '#D9A35B',
  font: 'sourceSerif',
  footerText: 'Holzbau Brunner GmbH · Registered office: Winterthur · UID CHE-123.456.789 (fictitious)',
}
