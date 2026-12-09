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
import { chf, formatDate, pct } from './format'
import type { Assessment, Indicator, LockedRisk, Risk, Totals } from './types'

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

  return {
    mode: ctx.mode,
    context: ctx,
    indicators: indicatorsFor(ctx),
    headcount: ctx.headcount.value,
    risks,
    locked,
    totals: totalsFor(risks),
    lines,
  }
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

function indicatorsFor(ctx: DataContext): Indicator[] {
  const ratio = ctx.stockValue.value > 0 ? ctx.stockSumInsured.value / ctx.stockValue.value : 1
  const list: Indicator[] = [
    {
      id: 'headcount',
      label: 'Employees vs insured persons (KTG)',
      value: `${ctx.headcount.value} employees`,
      reference: `${ctx.declaredHeadcount.value} declared`,
      status: ctx.headcount.value > ctx.declaredHeadcount.value ? 'high' : 'ok',
      riskId: 'payroll',
      source: ctx.headcount.source,
    },
    {
      id: 'payroll',
      label: 'Payroll vs declared payroll',
      value: chf(ctx.annualPayroll.value),
      reference: `${chf(ctx.declaredPayroll.value)} declared`,
      status: ctx.annualPayroll.value > ctx.declaredPayroll.value * 1.1 ? 'high' : 'ok',
      riskId: 'payroll',
      source: ctx.annualPayroll.source,
    },
    {
      id: 'inventory',
      label: 'Inventory vs stock sum insured',
      value: chf(ctx.stockValue.value),
      reference: `${chf(ctx.stockSumInsured.value)} insured (${pct(Math.min(1, ratio))})`,
      status: ratio >= 0.9 ? 'ok' : ratio >= 0.7 ? 'medium' : 'high',
      riskId: 'underinsurance',
      source: ctx.stockValue.source,
    },
    {
      id: 'bi',
      label: 'Gross profit vs interruption cover',
      value: chf(ctx.revenue.value * ctx.grossMarginRate.value),
      reference: ctx.hasBiCover ? 'Covered' : 'No cover',
      status: ctx.hasBiCover ? 'ok' : 'high',
      riskId: 'businessInterruption',
      source: ctx.revenue.source,
    },
  ]
  if (ctx.it.mfaAccounts !== null)
    list.push({
      id: 'mfa',
      label: 'Accounts with multi-factor authentication',
      value: `${ctx.it.mfaEnabled} of ${ctx.it.mfaAccounts}`,
      reference: 'Target: all',
      status: (ctx.it.mfaEnabled ?? 0) < ctx.it.mfaAccounts ? 'high' : 'ok',
      riskId: 'cyber',
      source: { kind: 'm365', label: 'Microsoft 365' },
    })
  if (ctx.noticeDeadline)
    list.push({
      id: 'renewal',
      label: 'Policy renewal: notice deadline',
      value: formatDate(ctx.noticeDeadline),
      reference: `Renewal ${formatDate(ctx.renewalDate)}`,
      status: 'medium',
      riskId: 'underinsurance',
      source: { kind: 'policies', label: 'Property and liability policies' },
    })
  return list
}
