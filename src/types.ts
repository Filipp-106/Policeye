/** Shared types for the demo state. Risk-model types live in src/logic/types.ts. */

/** How the client entered: not yet, documents only ("Get to know"), or connected systems. */
export type Mode = 'none' | 'getToKnow' | 'connected'

/** The four systems a client can connect. */
export type SourceId = 'bexio' | 'payroll' | 'm365' | 'policies'

/** Insurance lines we compare quotes for. */
export type LineId = 'property' | 'cyber' | 'bi'

export interface UploadedFile {
  name: string
  sizeBytes: number
  isSample: boolean
}

/** One field the (simulated) AI extracted from an uploaded document. Editable by the user. */
export interface ExtractedField {
  /** Key the risk engine reads, e.g. "stockSumInsured". */
  id: string
  documentId: string
  label: string
  kind: 'chf' | 'number' | 'date' | 'text'
  /** Current value as a string (the user may have edited it). */
  value: string
  /** Value the AI extracted, to show "edited" and allow reset. */
  originalValue: string
  /** Text from the document the value was read from. */
  snippet: string
  page: number | null
  /** 0..1 */
  confidence: number
  /** True when the value was not in the documents and the user must confirm it. */
  needsConfirmation?: boolean
}

export interface SignOff {
  advisorName: string
  advisorTitle: string
  /** ISO timestamp */
  at: string
}

/* ------------------------------------------------ Branded & signed report */

/** Who the client passes the report on to. Only changes the "Prepared for" line on the cover. */
export type RecipientId = 'board' | 'bank' | 'insurer' | 'auditor' | 'customer'

export type ReportFontId = 'dmSans' | 'inter' | 'lato' | 'sourceSerif' | 'merriweather'

/** The client's corporate design for the risk report. Saved in its own localStorage key. */
export interface Branding {
  companyName: string
  /** Free text, one line per address line. */
  address: string
  /** PNG, JPG or SVG as data URL; null = Policeye wordmark. */
  logoDataUrl: string | null
  /** Hex, e.g. "#16223F" */
  primaryColor: string
  secondaryColor: string
  font: ReportFontId
  /** Optional, e.g. registered office and UID number. */
  footerText: string
}

/** Draft → (Reviewed by advisor →) Signed by company → Final */
export type ReportStatus = 'draft' | 'reviewed' | 'signed' | 'final'

/** Self-assessment (company signature only) or advisor-reviewed (advisor review + company signature). */
export type ReportType = 'self' | 'advisor'

/** An insurance placement requested through Policeye. Approved = the advisor signed off this quote. */
export interface Placement {
  quoteId: string
  insurer: string
  /** ISO timestamp */
  requestedAt: string
}

/** A simulated signature: typed name, timestamp and the signature image. */
export interface Signature {
  name: string
  role: string
  /** Advisor only: FINMA register number (placeholder in the prototype). */
  registerNumber?: string
  /** ISO timestamp */
  at: string
  method: 'drawn' | 'typed'
  /** PNG data URL */
  imageDataUrl: string
}

export interface ReportWorkflow {
  type: ReportType
  /** Advisor review required, but the client keeps a self-assessment for internal use only. */
  internalUseOnly: boolean
  /** One advisor-reviewed report bought as add-on (simulated purchase), ISO timestamp. */
  reviewAddOnAt: string | null
  /** Final self-assessment picked at random for the internal QA sample; null = not drawn (yet). */
  qaSampled: boolean | null
  status: ReportStatus
  /** Starts at 1; goes up when a final report is sent back to Draft. */
  version: number
  recipient: RecipientId
  /** Report content at the first signature. If the content changes, the report goes back to Draft. */
  contentKey: string | null
  advisor: Signature | null
  management: Signature | null
  /** Assigned when the report first becomes final, e.g. "PE-2026-0142". Kept for later versions. */
  reportId: string | null
  finalizedAt: string | null
  /** SHA-256 (hex) of the final report content and signatures. */
  fingerprint: string | null
  /** Why the report went back to Draft (shown until the next signature). */
  resetReason: string | null
  /** The last final version that was withdrawn because the data changed (for the verify page). */
  withdrawn: { version: number; finalizedAt: string; withdrawnAt: string; fingerprint: string | null } | null
}

export interface DemoState {
  version: number
  mode: Mode
  connected: Record<SourceId, boolean>
  uploadedFiles: UploadedFile[]
  extraction: ExtractedField[] | null
  /** "Simulate change" applied (3 new hires + inventory +40%). */
  changeSimulated: boolean
  changeSimulatedAt: string | null
  /** Key: risk id (e.g. "cyber") or "quote:<lineId>". */
  signOffs: Record<string, SignOff>
  /** Chosen quote per insurance line; falls back to the recommended quote. */
  selectedQuotes: Partial<Record<LineId, string>>
  currentPlan: string
  reportGeneratedAt: string | null
  lastRiskId: string | null
  seenAlertIds: string[]
  /** Insurance placements requested through Policeye, per line. */
  placements: Partial<Record<LineId, Placement>>
  /** Review and signature workflow of the risk report. */
  report: ReportWorkflow
}
