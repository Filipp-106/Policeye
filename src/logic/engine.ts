/**
 * Risk engine: demo state -> data context -> risks, totals, insurance lines.
 * Pure functions, recalculated whenever the demo state changes.
 */
import type { DemoState } from '../types'
import { evaluateLines } from './benchmark'
import { buildContext, type DataContext } from './context'
import { sumFigures } from './figures'
import {
  RISK_META,
  assessBusinessInterruption,
  assessCyber,
  assessDataProtection,
  assessInternalControl,
  assessKeyPerson,
  assessPayroll,
  assessUnderinsurance,
} from './risks'
import type { Assessment, LockedRisk, Risk, Totals } from './types'

const TOTAL_SOURCE = { kind: 'model' as const, label: 'Calculated per risk (see risk detail)' }

export function assess(state: DemoState): Assessment | null {
  const ctx = buildContext(state)
  if (!ctx) return null
  return assessContext(ctx, state)
}

export function assessContext(ctx: DataContext, state: Pick<DemoState, 'selectedQuotes'>): Assessment {
  const lines = evaluateLines(ctx, state.selectedQuotes)
  const candidates: Array<Risk | null> = [
    assessUnderinsurance(ctx, lines),
    assessCyber(ctx, lines),
    assessBusinessInterruption(ctx, lines),
    assessPayroll(ctx),
    assessInternalControl(ctx),
    assessKeyPerson(ctx),
    assessDataProtection(ctx),
  ]
  const risks = candidates
    .filter((r): r is Risk => r !== null)
    .sort((a, b) => b.score - a.score || b.uncoveredSevere.value - a.uncoveredSevere.value)

  const locked: LockedRisk[] = []
  if (!risks.some((r) => r.id === 'internalControl'))
    locked.push({
      id: 'internalControl',
      assessed: false,
      ...RISK_META.internalControl,
      lockedReason: 'Connect bexio to check who approves and pays supplier invoices.',
      requires: ['bexio'],
    })
  if (!risks.some((r) => r.id === 'keyPerson'))
    locked.push({
      id: 'keyPerson',
      assessed: false,
      ...RISK_META.keyPerson,
      lockedReason: 'Connect bexio to check how much revenue depends on the owner.',
      requires: ['bexio'],
    })
  if (!risks.some((r) => r.id === 'dataProtection'))
    locked.push({
      id: 'dataProtection',
      assessed: false,
      ...RISK_META.dataProtection,
      lockedReason: 'Connect Microsoft 365 to check your webshop and customer data.',
      requires: ['m365'],
    })

  return { mode: ctx.mode, headcount: ctx.headcount.value, risks, locked, totals: totalsFor(risks), lines }
}

function totalsFor(risks: Risk[]): Totals {
  const n = risks.length
  const recommended = risks.map((r) => r.options.find((o) => o.id === r.recommendedOptionId)!)
  return {
    riskCount: n,
    highCount: risks.filter((r) => r.severity === 'high').length,
    exposure: {
      ...sumFigures(
        risks.map((r) => ({ label: r.name, figure: r.severe })),
        `Sum of the severe cases (1-in-20-year losses) of ${n} risks`,
        TOTAL_SOURCE,
      ),
      note: 'Each risk’s bad-year loss, added up. They rarely all happen in the same year: read it as what is at stake, not a forecast.',
    },
    uncoveredExposure: {
      ...sumFigures(
        risks.map((r) => ({ label: r.name, figure: r.uncoveredSevere })),
        `Sum of the uncovered severe cases of ${n} risks`,
        TOTAL_SOURCE,
      ),
      note: 'What the company would pay itself today if each risk hit in a bad year, after what existing policies pay.',
    },
    eal: sumFigures(
      risks.map((r) => ({ label: r.name, figure: r.eal })),
      `Sum of the expected annual losses of ${n} risks`,
      TOTAL_SOURCE,
    ),
    uncoveredEal: sumFigures(
      risks.map((r) => ({ label: r.name, figure: r.uncoveredEal })),
      `Sum of the uncovered expected annual losses of ${n} risks`,
      TOTAL_SOURCE,
    ),
    afterMeasures: {
      uncoveredExposure: recommended.reduce((s, o) => s + o.residualSevere, 0),
      uncoveredEal: recommended.reduce((s, o) => s + o.residualEal, 0),
      annualCost: recommended.reduce((s, o) => s + o.annualCost.value, 0),
    },
  }
}
