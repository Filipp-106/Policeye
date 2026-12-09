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
}
