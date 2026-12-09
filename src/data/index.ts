/**
 * Typed access to the seed data (JSON files in this folder).
 * All company data is fictitious.
 */
import type { RiskId, Severity } from '../logic/types'
import type { SourceId } from '../types'
import advisorJson from './advisor.json'
import alertsJson from './alerts.json'
import bexioJson from './bexio.json'
import companyJson from './company.json'
import extractionJson from './extraction.json'
import itJson from './it.json'
import payrollJson from './payroll.json'
import policiesJson from './policies.json'
import quotesJson from './quotes.json'
import changeJson from './simulatedChange.json'
import aiTextsJson from './aiTexts.json'

export interface PolicyRecord {
  id: 'property' | 'liability' | 'uvg' | 'ktg'
  type: string
  insurer: string
  policyNumber: string
  renewalDate: string
  noticeDeadline?: string
  premium: number
  sumsInsured?: Array<{ item: string; amount: number }>
  deductible?: number
  declaredPayroll?: number
  declaredHeadcount?: number
  premiumRate?: number
  covers: string[]
  notCovered: string[]
  clauses: string[]
}

export interface QuoteRecord {
  id: string
  insurer: string
  priceFactor: number
  deductible?: number
  waitingDays?: number
  features: Record<string, boolean>
  exclusions: string[]
  precondition?: string
}

export interface LineRecord {
  label: string
  riskId: RiskId
  coverDescription: string
  criteria: Array<{ id: string; label: string; weight: number }>
  quotes: QuoteRecord[]
}

export interface AlertRecord {
  id: string
  date?: string
  source: SourceId | 'model'
  title: string
  detail: string
  riskIds: RiskId[]
  severity: Severity
}

export interface ExtractionDocument {
  id: string
  sampleFile: string
  title: string
  kind: string
}

export interface ExtractionFieldRecord {
  id: string
  documentId: string
  label: string
  kind: 'chf' | 'number' | 'date' | 'text'
  value: string
  snippet: string
  page: number | null
  confidence: number
  needsConfirmation?: boolean
}

export interface AiTexts {
  explanations: Record<RiskId, { connected: string; getToKnow?: string }>
  reportSummary: string
  reportSummaryGetToKnow: string
  dashboardInsight: string
  dashboardInsightGetToKnow: string
}

export const company = companyJson
export const bexio = bexioJson
export const payroll = payrollJson
export const it = itJson
export const advisor = advisorJson
export const simulatedChange = changeJson
export const policies = policiesJson.policies as PolicyRecord[]
export const quoteLines = quotesJson.lines as Record<'property' | 'cyber' | 'bi', LineRecord>
export const alerts = alertsJson as { baseline: AlertRecord[]; afterChange: AlertRecord[] }
export const extraction = extractionJson as {
  documents: ExtractionDocument[]
  steps: string[]
  fields: ExtractionFieldRecord[]
}
export const aiTexts = aiTextsJson as AiTexts

export function getPolicy(id: PolicyRecord['id']): PolicyRecord {
  const p = policies.find((x) => x.id === id)
  if (!p) throw new Error(`Policy ${id} missing in policies.json`)
  return p
}
