import type { LineId, Mode, SourceId } from '../types'
import type { DataContext } from './context'

export type RiskId =
  | 'underinsurance'
  | 'cyber'
  | 'businessInterruption'
  | 'payroll'
  | 'internalControl'
  | 'keyPerson'
  | 'dataProtection'

export type RiskCategory = 'Property' | 'Cyber' | 'Operations' | 'People' | 'Finance' | 'Compliance'

/** Where a number comes from. Shown next to every input in "How we calculated this". */
export type SourceKind = SourceId | 'document' | 'user' | 'estimate' | 'model' | 'quote'

export interface Source {
  kind: SourceKind
  /** e.g. "bexio · account 1200" or "Risk model" */
  label: string
}

export type InputFormat = 'chf' | 'pct' | 'number' | 'days' | 'months' | 'factor' | 'perYear' | 'text'

/** One input of a calculation, with its value and source. */
export interface Input {
  label: string
  value: number | string
  format: InputFormat
  source: Source
}

/** A calculated number with everything needed to explain it. */
export interface Figure {
  value: number
  /** Generic rule, e.g. "Frequency × average loss per event" */
  formula: string
  /** The rule with numbers, e.g. "8% × CHF 15'000" */
  calculation: string
  inputs: Input[]
  note?: string
}

export type Severity = 'high' | 'medium' | 'low'

/** 'update' = fix an outdated declaration or policy (e.g. report new employees to the insurer). */
export type TreatmentType = 'accept' | 'mitigate' | 'control' | 'transfer' | 'combined' | 'update'

export interface TreatmentOption {
  id: string
  type: TreatmentType
  label: string
  description: string
  annualCost: Figure
  residualEal: number
  residualSevere: number
  /** Uncovered expected annual loss avoided by this option. */
  ealReduction: number
  totalCostOfRisk: Figure
  available: boolean
  unavailableReason?: string
  recommended: boolean
  /** Transfer options: insurance line to compare quotes for. */
  line?: LineId
}

export interface Signal {
  source: Source
  text: string
  date?: string
}

export interface WorkedExample {
  title: string
  rows: Array<{ label: string; value: string; emphasis?: boolean }>
  note?: string
}

export interface Risk {
  id: RiskId
  assessed: true
  name: string
  category: RiskCategory
  /** One line for the risk card. */
  headline: string
  /** True if some inputs are estimates ("Get to know" mode). */
  isEstimate: boolean
  frequency: Figure
  averageLoss: Figure
  eal: Figure
  coveredEal: number
  uncoveredEal: Figure
  severe: Figure
  coveredSevere: Figure
  uncoveredSevere: Figure
  /** Plain words on what is covered today. */
  coverNote: string
  likelihood: number
  impact: number
  score: number
  severity: Severity
  signals: Signal[]
  /** Values for the AI explanation template. */
  textValues: Record<string, string>
  /** Raw numbers some screens need (e.g. for charts). */
  numbers?: Record<string, number>
  example?: WorkedExample
  /** Cash effect that is not a loss, e.g. premium back-payment at the payroll audit. */
  cashImpact?: Figure
  options: TreatmentOption[]
  recommendedOptionId: string
}

export interface LockedRisk {
  id: RiskId
  assessed: false
  name: string
  category: RiskCategory
  lockedReason: string
  requires: SourceId[]
}

export interface Totals {
  riskCount: number
  highCount: number
  /** Sum of severe cases across risks. */
  exposure: Figure
  /** Sum of uncovered severe cases: what the company would pay itself. */
  uncoveredExposure: Figure
  eal: Figure
  uncoveredEal: Figure
  /** With all recommended measures in place. */
  afterMeasures: {
    uncoveredExposure: number
    uncoveredEal: number
    annualCost: number
  }
}

export interface QuoteEvaluation {
  id: string
  insurer: string
  premium: Figure
  sumInsured: number
  deductible: number | null
  waitingDays: number | null
  coverageScore: Figure
  criteria: Array<{ id: string; label: string; weight: number; met: boolean }>
  exclusions: string[]
  precondition?: string
  aboveBand: boolean
  belowBand: boolean
  commission: Figure | null
  recommended: boolean
}

export interface LineEvaluation {
  id: LineId
  label: string
  riskId: RiskId
  coverDescription: string
  sumInsured: Figure
  benchmark: Figure
  bandLow: number
  bandHigh: number
  quotes: QuoteEvaluation[]
  recommendedQuoteId: string
  selectedQuoteId: string
}

/** A value Policeye watches continuously (Monitor screen). */
export interface Indicator {
  id: string
  label: string
  value: string
  reference: string
  status: Severity | 'ok'
  riskId?: RiskId
  source: Source
}

export interface Assessment {
  mode: Mode
  context: DataContext
  indicators: Indicator[]
  /** Employees today (for size-based pricing). */
  headcount: number
  risks: Risk[]
  locked: LockedRisk[]
  totals: Totals
  lines: Record<LineId, LineEvaluation>
}
