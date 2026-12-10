/**
 * Review and signature workflow of the risk report:
 * Draft → Reviewed by advisor → Signed by company → Final.
 *
 * Simulated in the prototype: signatures are typed or drawn in the browser, the report ID, fingerprint and
 * verification are stored in localStorage. In production: qualified electronic signature (QES) through a
 * Swiss provider and verification hosted by Policeye.
 */
import type { DemoState, ReportStatus, ReportWorkflow } from '../types'
import { proposal } from './earnings'
import type { Assessment } from './types'

export const REPORT_STATUSES: Array<{ id: ReportStatus; label: string }> = [
  { id: 'draft', label: 'Draft' },
  { id: 'reviewed', label: 'Reviewed by advisor' },
  { id: 'signed', label: 'Signed by company' },
  { id: 'final', label: 'Final' },
]

export const WATERMARK_TEXT = 'DRAFT – not yet reviewed'

/** First report number of the demo: PE-2026-0142. */
const REPORT_NUMBER = 142

export function statusIndex(status: ReportStatus): number {
  return REPORT_STATUSES.findIndex((s) => s.id === status)
}

export function statusLabel(status: ReportStatus): string {
  return REPORT_STATUSES[statusIndex(status)]?.label ?? 'Draft'
}

export function createInitialWorkflow(): ReportWorkflow {
  return {
    status: 'draft',
    version: 1,
    recipient: 'board',
    contentKey: null,
    advisor: null,
    management: null,
    reportId: null,
    finalizedAt: null,
    fingerprint: null,
    resetReason: null,
    withdrawn: null,
  }
}

/** "PE-2026-0142": year of the first final version plus the report number. */
export function makeReportId(at: Date): string {
  return `PE-${at.getFullYear()}-${String(REPORT_NUMBER).padStart(4, '0')}`
}

/**
 * Everything that is printed in the report, as one string. If it changes after the first signature,
 * the signatures no longer match the content and the report goes back to Draft.
 * Branding (logo, colours, font, address, footer) only changes the look and is not part of it.
 * Advisor sign-offs are handled directly: undoing one sends the report back to Draft.
 */
export function reportContentKey(a: Assessment, state: DemoState): string {
  const t = a.totals
  return JSON.stringify({
    generatedAt: state.reportGeneratedAt,
    recipient: state.report.recipient,
    mode: a.mode,
    plan: state.currentPlan,
    headcount: a.headcount,
    change: state.changeSimulated,
    documents: state.uploadedFiles.length,
    risks: a.risks.map((r) => [
      r.id,
      r.severity,
      Math.round(r.eal.value),
      Math.round(r.severe.value),
      Math.round(r.uncoveredSevere.value),
      r.recommendedOptionId,
    ]),
    totals: [t.eal.value, t.exposure.value, t.uncoveredExposure.value, t.afterMeasures.annualCost, t.afterMeasures.uncoveredExposure].map(Math.round),
    proposal: proposal(a).map((p) => [p.line, p.quote.id, Math.round(p.quote.premium.value)]),
  })
}

/** Plain-English reason why the content changed, for the "Back to draft" note. */
export function changeReason(signedKey: string, currentKey: string | null): string {
  if (!currentKey) return 'The report data is no longer available.'
  try {
    const before = JSON.parse(signedKey) as Record<string, unknown>
    const after = JSON.parse(currentKey) as Record<string, unknown>
    const changed = (k: string) => JSON.stringify(before[k]) !== JSON.stringify(after[k])
    if (changed('generatedAt')) return 'The report was regenerated.'
    if (changed('change')) return 'New data arrived after signing (3 new hires, inventory +40%).'
    if (changed('recipient')) return 'The intended recipient changed.'
    if (changed('proposal')) return 'The insurance proposal changed.'
    if (changed('plan')) return 'The plan changed, so the earnings section changed.'
  } catch {
    // fall through
  }
  return 'The report data changed after it was signed.'
}

/** Back to Draft: signatures are removed; a final report gets a new version number. */
export function backToDraft(report: ReportWorkflow, reason: string): ReportWorkflow {
  if (report.status === 'draft' && !report.contentKey) return report
  const wasFinal = report.status === 'final'
  return {
    ...report,
    status: 'draft',
    version: wasFinal ? report.version + 1 : report.version,
    contentKey: null,
    advisor: null,
    management: null,
    finalizedAt: null,
    fingerprint: null,
    resetReason: reason,
    withdrawn:
      wasFinal && report.finalizedAt
        ? { version: report.version, finalizedAt: report.finalizedAt, withdrawnAt: new Date().toISOString(), fingerprint: report.fingerprint }
        : report.withdrawn,
  }
}

/** The exact text the fingerprint is calculated from: report content, ID, version and both signatures. */
export function fingerprintPayload(report: ReportWorkflow, reportId: string, finalizedAt: string): string {
  const sig = (s: ReportWorkflow['advisor']) =>
    s ? { name: s.name, role: s.role, registerNumber: s.registerNumber ?? null, at: s.at, method: s.method, image: s.imageDataUrl } : null
  return JSON.stringify({
    reportId,
    version: report.version,
    finalizedAt,
    content: report.contentKey,
    advisor: sig(report.advisor),
    management: sig(report.management),
  })
}

/** SHA-256 with the browser's Web Crypto API (needs https or localhost). */
export async function sha256Hex(text: string): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error('Web Crypto is only available on https or localhost.')
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** First 16 hex digits in groups of four: "3f9a 21c0 7be4 d512". */
export function shortFingerprint(hex: string | null): string {
  if (!hex) return '–'
  return (hex.slice(0, 16).match(/.{4}/g) ?? []).join(' ')
}

/** Link the QR code points to, e.g. https://filipp-106.github.io/Policeye/#/verify/PE-2026-0142 */
export function verifyUrl(reportId: string): string {
  return `${window.location.origin}${window.location.pathname}#/verify/${reportId}`
}
