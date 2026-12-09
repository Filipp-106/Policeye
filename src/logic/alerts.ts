/**
 * Early-warning alerts: past alerts from the seed data, plus the alerts that appear
 * when "Simulate change" is clicked. Their texts are filled with live figures.
 */
import { alerts as alertData, payroll, simulatedChange } from '../data'
import type { DemoState } from '../types'
import { chf, fillTemplate, pct } from './format'
import type { Assessment, RiskId, Severity } from './types'

export interface AlertItem {
  id: string
  /** ISO date or timestamp */
  date: string
  source: string
  title: string
  detail: string
  riskIds: RiskId[]
  severity: Severity
  fromChange: boolean
}

/** Alerts for the current state, newest first. Monitoring needs connected systems. */
export function buildAlerts(state: DemoState, a: Assessment | null, before?: Assessment | null): AlertItem[] {
  if (!a || a.mode !== 'connected') return []
  const items: AlertItem[] = alertData.baseline.map((x) => ({
    ...x,
    date: x.date ?? '2026-12-01',
    fromChange: false,
  }))

  if (state.changeSimulated) {
    const ctx = a.context
    const under = a.risks.find((r) => r.id === 'underinsurance')
    const values: Record<string, string> = {
      newHires: String(simulatedChange.newHires),
      headcountBefore: String(payroll.headcount),
      headcount: String(ctx.headcount.value),
      annualPayroll: chf(ctx.annualPayroll.value),
      payrollGap: chf(Math.max(0, ctx.annualPayroll.value - ctx.declaredPayroll.value)),
      uninsuredEmployees: String(Math.max(0, ctx.headcount.value - ctx.declaredHeadcount.value)),
      inventoryGrowth: pct(simulatedChange.inventoryGrowth),
      stockValue: chf(ctx.stockValue.value),
      insuredShare: under?.textValues.insuredShare ?? '–',
      exampleGap: under?.textValues.exampleGap ?? '–',
      exposureDelta: before ? chf(a.totals.uncoveredExposure.value - before.totals.uncoveredExposure.value) : '',
    }
    const at = state.changeSimulatedAt ?? new Date().toISOString()
    for (const x of alertData.afterChange) {
      items.push({
        ...x,
        title: fillTemplate(x.title, values),
        detail: fillTemplate(x.detail, values),
        date: at,
        fromChange: true,
      })
    }
  }

  return items.sort((x, y) => (x.fromChange === y.fromChange ? y.date.localeCompare(x.date) : x.fromChange ? -1 : 1))
}
