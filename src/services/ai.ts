/**
 * ============================================================================
 *  AI SERVICE - simulated
 * ============================================================================
 *  Everything "the AI" does in the prototype goes through this one module:
 *    1. readDocuments  - read uploaded documents and extract key fields
 *    2. explainRisk    - write a plain-language explanation of a risk
 *    3. summarize      - write the summary of the risk report
 *
 *  In the prototype nothing leaves the browser: document reading returns the
 *  prepared results in src/data/extraction.json, and explanations are prepared
 *  texts (src/data/aiTexts.json) filled with live figures from the risk engine.
 *
 *  To use a real AI later (production setup: model hosted in Switzerland),
 *  implement the AiService interface below with API calls and swap the export.
 *  Note: the AI only reads and writes text. All CHF figures come from the fixed
 *  rules in src/config/riskModel.ts, never from the AI.
 * ============================================================================
 */
import { company, aiTexts, extraction } from '../data'
import { chf } from '../logic/format'
import { fillTemplate } from '../logic/format'
import type { Assessment, Risk } from '../logic/types'
import type { ExtractedField, Mode, UploadedFile } from '../types'

export interface ReadingProgress {
  /** 0-based index of the current step */
  step: number
  total: number
  label: string
}

export interface AiService {
  /** Reads the documents the user chose and extracts sums insured, deductibles, exclusions, dates, headcount. */
  readDocuments(files: UploadedFile[], onProgress: (p: ReadingProgress) => void): Promise<ExtractedField[]>
  /** Plain-language explanation of why a risk was flagged. In production: generated once per change and cached. */
  explainRisk(risk: Risk, mode: Mode): string
  /** Summary paragraph for the risk report. */
  summarize(assessment: Assessment, documentCount: number): string
}

/** Prepared extraction results as editable fields. */
export function preparedExtraction(): ExtractedField[] {
  return extraction.fields.map((f) => ({ ...f, originalValue: f.value }))
}

/** The sample documents in /public/samples. */
export function sampleFiles(): UploadedFile[] {
  return extraction.documents.map((d) => ({ name: d.sampleFile, sizeBytes: 0, isSample: true }))
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Total duration of the simulated reading sequence (ms). */
const READING_DURATION_MS = 5_200

const simulatedAi: AiService = {
  async readDocuments(_files, onProgress) {
    const steps = extraction.steps
    const perStep = READING_DURATION_MS / steps.length
    for (let i = 0; i < steps.length; i++) {
      onProgress({ step: i, total: steps.length, label: steps[i] })
      await sleep(perStep)
    }
    onProgress({ step: steps.length, total: steps.length, label: 'Done' })
    // Any file maps to the demo company's prepared results. Files never leave the browser.
    return preparedExtraction()
  },

  explainRisk(risk, mode) {
    const texts = aiTexts.explanations[risk.id]
    const template =
      risk.textValues.variant === 'noGap' && 'noGap' in texts
        ? (texts as { noGap: string }).noGap
        : mode === 'getToKnow' && texts.getToKnow
          ? texts.getToKnow
          : texts.connected
    return fillTemplate(template, risk.textValues)
  },

  summarize(assessment, documentCount) {
    const top = [...assessment.risks]
      .sort((a, b) => b.uncoveredSevere.value - a.uncoveredSevere.value)
      .slice(0, 3)
      .map((r) => `${r.name.toLowerCase()} (${chf(r.uncoveredSevere.value)})`)
    const topRisks = top.length > 1 ? `${top.slice(0, -1).join(', ')} and ${top[top.length - 1]}` : (top[0] ?? '–')
    const t = assessment.totals
    return fillTemplate(assessment.mode === 'getToKnow' ? aiTexts.reportSummaryGetToKnow : aiTexts.reportSummary, {
      company: company.name,
      riskCount: t.riskCount,
      exposure: chf(t.exposure.value),
      uncoveredExposure: chf(t.uncoveredExposure.value),
      topRisks,
      afterUncovered: chf(t.afterMeasures.uncoveredExposure),
      afterCost: chf(t.afterMeasures.annualCost),
      documentCount,
    })
  },
}

export const ai: AiService = simulatedAi
