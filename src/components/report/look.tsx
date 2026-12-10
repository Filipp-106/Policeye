/**
 * Shared pieces of the branded risk report: theme, logo, status pill, "Prepared with Policeye" mark and footer line.
 * The branding applies to the report only; the rest of the app keeps the Policeye design.
 */
import { useEffect, type CSSProperties } from 'react'
import { POLICEYE_DEFAULT_BRANDING, loadGoogleFont, reportFont, type ReportFont } from '../../data/brandingPresets'
import { reportTheme, type ReportTheme } from '../../logic/color'
import { featureAccess, type FeatureAccess } from '../../logic/earnings'
import { formatDate } from '../../logic/format'
import { WATERMARK_TEXT, statusLabel } from '../../logic/reportWorkflow'
import { useDemo } from '../../state/DemoState'
import type { Branding, ReportWorkflow } from '../../types'
import { EyeLogo, Wordmark, cx } from '../ui'

export interface ReportLook {
  access: FeatureAccess
  /** Branding used for the report: the client's, or Policeye default if the plan doesn't include it. */
  branding: Branding
  theme: ReportTheme
  font: ReportFont
}

export function useReportLook(): ReportLook {
  const { state, branding } = useDemo()
  const access = featureAccess(state.currentPlan, state.featuresUnlocked, 'brandedSignedReport')
  return lookFor(access.enabled ? branding : POLICEYE_DEFAULT_BRANDING, access)
}

export function lookFor(branding: Branding, access: FeatureAccess): ReportLook {
  return { access, branding, theme: reportTheme(branding), font: reportFont(branding.font) }
}

/** Loads the report font from Google Fonts when it is first needed. */
export function useReportFont(font: ReportFont) {
  useEffect(() => loadGoogleFont(font.google), [font.google])
}

/** CSS variables the report's class names read, e.g. text-(--r-ink). */
export function themeStyle(theme: ReportTheme, font: ReportFont): CSSProperties {
  return {
    '--r-primary': theme.primary,
    '--r-secondary': theme.secondary,
    '--r-ink': theme.ink,
    '--r-accent-ink': theme.accentInk,
    '--r-on-primary': theme.onPrimary,
    '--r-tint': theme.tint,
    fontFamily: font.family,
  } as CSSProperties
}

/** Client logo, or the Policeye wordmark if no logo is set. */
export function BrandLogo({ branding, size }: { branding: Branding; size: 'cover' | 'header' }) {
  if (branding.logoDataUrl) {
    return (
      <img
        src={branding.logoDataUrl}
        alt={`${branding.companyName} logo`}
        className={cx('block w-auto object-contain object-left', size === 'cover' ? 'max-h-[72px] max-w-[340px]' : 'max-h-[26px] max-w-[160px]')}
      />
    )
  }
  return <Wordmark className={size === 'cover' ? 'text-[32px]' : 'text-[16px]'} />
}

/** Fixed mark in the report footer. Always in the Policeye design, whatever the client's branding. */
export function PreparedWithPoliceye() {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap" style={{ fontFamily: '"DM Sans", ui-sans-serif, sans-serif' }}>
      <EyeLogo className="h-3.5 w-3.5" />
      <span className="text-muted">Prepared with</span>
      <Wordmark className="text-[10.5px]" />
    </span>
  )
}

/** "PE-2026-0142 · v1" when final, otherwise "Draft · v1"; without signing: the report date. */
export function reportIdLabel(report: ReportWorkflow, signing: boolean, generatedAt: string): string {
  if (!signing) return `Generated ${formatDate(generatedAt)}`
  if (report.status === 'final' && report.reportId) return `${report.reportId} · v${report.version}`
  return `Draft · v${report.version}`
}

export function ReportFooterLine({ branding, idLabel, className }: { branding: Branding; idLabel: string; className?: string }) {
  const text = branding.footerText.trim() || [branding.companyName, branding.address.split('\n').join(', ')].filter(Boolean).join(' · ')
  return (
    <div className={cx('flex items-center justify-between gap-4 border-t border-line pt-2 text-[9.5px] text-muted', className)}>
      <span className="min-w-0 flex-1 truncate">{text}</span>
      <PreparedWithPoliceye />
      <span className="num font-semibold whitespace-nowrap text-(--r-ink)">{idLabel}</span>
    </div>
  )
}

const PILL: Record<ReportWorkflow['status'], string> = {
  draft: 'bg-medium-bg text-medium',
  reviewed: 'bg-card text-accent',
  signed: 'bg-card text-accent',
  final: 'bg-low-bg text-low',
}

export function StatusPill({ report }: { report: ReportWorkflow }) {
  return (
    <span className={cx('inline-flex items-center rounded-[2px] px-2 py-1 text-[10px] font-bold tracking-[0.08em] uppercase', PILL[report.status])}>
      {report.status === 'draft' ? 'Draft · not yet reviewed' : statusLabel(report.status)}
    </span>
  )
}

/* Diagonal draft watermark. On screen a tiled overlay; in print one large mark repeated on every page. */
const WATERMARK_TILE = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='460' height='300'><text x='50%' y='50%' text-anchor='middle' dominant-baseline='middle' transform='rotate(-30 230 150)' font-family='DM Sans, Arial, sans-serif' font-size='26' font-weight='700' letter-spacing='2' fill='rgba(22,34,63,0.085)'>${WATERMARK_TEXT}</text></svg>`,
)}")`

export function DraftWatermark() {
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-0 z-10 print:hidden" style={{ backgroundImage: WATERMARK_TILE }} />
      <div aria-hidden className="report-watermark-print hidden">
        <span>{WATERMARK_TEXT}</span>
      </div>
    </>
  )
}
