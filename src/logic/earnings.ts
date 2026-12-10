/**
 * What the client pays and what Policeye earns, from src/config/businessModel.ts.
 * Shown transparently on the quotes, plans and report screens.
 */
import { businessModel, type Plan } from '../config/businessModel'
import type { LineId } from '../types'
import { selectedQuote } from './benchmark'
import { figure, input } from './figures'
import { chf, formatNumber, pct } from './format'
import type { Assessment, Figure, QuoteEvaluation } from './types'

const BM_SOURCE = { kind: 'model' as const, label: 'Business model (config)' }

export interface ProposalLine {
  line: LineId
  label: string
  riskName: string
  quote: QuoteEvaluation
}

/** Insurance lines whose risk's recommended treatment is a transfer, with the selected quote. */
export function proposal(a: Assessment): ProposalLine[] {
  const out: ProposalLine[] = []
  for (const risk of a.risks) {
    const rec = risk.options.find((o) => o.id === risk.recommendedOptionId)
    if (rec?.line) {
      const line = a.lines[rec.line]
      out.push({ line: rec.line, label: line.label, riskName: risk.name, quote: selectedQuote(line) })
    }
  }
  const order: LineId[] = ['property', 'cyber', 'bi']
  return out.sort((x, y) => order.indexOf(x.line) - order.indexOf(y.line))
}

export function getPlan(planId: string): Plan {
  return businessModel.plans.find((p) => p.id === planId) ?? businessModel.plans[0]
}

export type PlanFeatureId = 'brandedReport' | 'advisorReviewedReport'

/** True if the plan includes the feature (see planFeatures in the business model). */
export function planIncludes(planId: string, featureId: PlanFeatureId): boolean {
  return businessModel.planFeatures.some((f) => f.id === featureId && f.includedInPlans.includes(planId))
}

/** The plan's feature list for the plans screen: its features, the plan features it includes and paid add-ons. */
export function planFeatureList(plan: Plan): Array<{ label: string; addOn?: boolean }> {
  const bm = businessModel
  const list: Array<{ label: string; addOn?: boolean }> = [
    ...plan.features.map((label) => ({ label })),
    ...bm.planFeatures.filter((f) => f.includedInPlans.includes(plan.id)).map((f) => ({ label: f.label })),
  ]
  if (!planIncludes(plan.id, 'advisorReviewedReport') && bm.advisorReviewAddOnPrice !== null) {
    list.push({ label: `Advisor-reviewed report: ${chf(bm.advisorReviewAddOnPrice)} per report`, addOn: true })
  }
  return list
}

/** Names of the plans that include a feature, e.g. "Monitor or Monitor + Advisor". */
export function plansIncluding(featureId: PlanFeatureId): string {
  const ids = businessModel.planFeatures.find((f) => f.id === featureId)?.includedInPlans ?? []
  return businessModel.plans.filter((p) => ids.includes(p.id)).map((p) => p.name).join(' or ')
}

export interface FeatureAccess {
  enabled: boolean
  includedIn: string
}

/** Can the client use the feature with the current plan. */
export function featureAccess(planId: string, featureId: PlanFeatureId): FeatureAccess {
  return { enabled: planIncludes(planId, featureId), includedIn: plansIncluding(featureId) }
}

/** Size multiplier for the monthly price (1 if size pricing is off). */
export function sizeMultiplier(headcount: number): { multiplier: number; band: string | null } {
  const sp = businessModel.sizePricing
  if (!sp.enabled) return { multiplier: 1, band: null }
  const band = sp.bands.find((b) => headcount >= b.minEmployees && headcount <= b.maxEmployees) ?? sp.bands[sp.bands.length - 1]
  return { multiplier: band.multiplier, band: band.label }
}

/** Monthly price a client of this size pays for a plan (0 if subscriptions are switched off). */
export function monthlyPrice(plan: Plan, headcount: number): number {
  if (!businessModel.subscriptionEnabled || plan.oneOff) return 0
  return Math.round(plan.monthlyPriceCHF * sizeMultiplier(headcount).multiplier)
}

export interface Earnings {
  plan: Plan
  subscription: Figure
  commission: Figure
  credit: number
  clientPaysSubscription: number
  total: Figure
  premiums: number
}

/** Year-1 earnings of Policeye from one client: subscription + commission, transparently. */
export function earningsFor(planId: string, headcount: number, lines: ProposalLine[]): Earnings {
  const bm = businessModel
  const plan = getPlan(planId)
  const { multiplier, band } = sizeMultiplier(headcount)
  const monthly = monthlyPrice(plan, headcount)
  const months = plan.oneOff ? 0 : Math.max(0, 12 - bm.freeTrialMonths)
  const subscriptionValue = monthly * months

  const subscription = figure(
    subscriptionValue,
    bm.subscriptionEnabled ? 'Monthly price × months billed in year 1' : 'Subscription switched off (commission-only model)',
    `${chf(monthly)} × ${months} months`,
    [
      input(`Plan "${plan.name}"`, plan.monthlyPriceCHF, 'chf', BM_SOURCE),
      ...(band ? [input(`Size band ${band}`, multiplier, 'factor', BM_SOURCE)] : []),
      input('Free trial months', bm.freeTrialMonths, 'number', BM_SOURCE),
    ],
    plan.oneOff ? 'One-off check, no subscription.' : undefined,
  )

  const premiums = lines.reduce((s, l) => s + l.quote.premium.value, 0)
  const commissionValue = bm.commissionEnabled ? premiums * bm.commissionRate : 0
  const commission = figure(
    commissionValue,
    bm.commissionEnabled ? 'Premiums of the proposed policies × commission rate' : 'Commission switched off (subscription-only model)',
    `${chf(premiums)} × ${pct(bm.commissionRate)}`,
    [
      ...lines.map((l) => input(`${l.label} (${l.quote.insurer})`, l.quote.premium.value, 'chf', { kind: 'quote' as const, label: l.quote.insurer })),
      input('Commission rate', bm.commissionRate, 'pct', BM_SOURCE),
    ],
    'Paid by the insurers out of the premium. The client does not pay it on top.',
  )

  const credit = bm.commissionOffsetsSubscription ? Math.min(subscriptionValue, commissionValue) : 0
  const clientPaysSubscription = subscriptionValue - credit
  const totalValue = clientPaysSubscription + commissionValue
  const total = figure(
    totalValue,
    bm.commissionOffsetsSubscription
      ? 'Subscription − commission credit + commission'
      : 'Subscription + commission',
    bm.commissionOffsetsSubscription
      ? `${chf(subscriptionValue)} − ${chf(credit)} + ${chf(commissionValue)}`
      : `${chf(subscriptionValue)} + ${chf(commissionValue)}`,
    [
      input('Subscription (year 1)', subscriptionValue, 'chf', BM_SOURCE),
      input('Commission (year 1)', commissionValue, 'chf', BM_SOURCE),
      ...(bm.commissionOffsetsSubscription ? [input('Commission credited against subscription', credit, 'chf', BM_SOURCE)] : []),
    ],
  )

  return { plan, subscription, commission, credit, clientPaysSubscription, total, premiums }
}

/** "8%" for UI text. */
export function commissionRateLabel(): string {
  return `${formatNumber(businessModel.commissionRate * 100, businessModel.commissionRate * 100 % 1 ? 1 : 0)}%`
}
