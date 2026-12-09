/**
 * Fair-price benchmark and quote comparison.
 * Benchmark premium = (base premium + rate per mille x sum insured / 1'000) x industry factor x size factor.
 * Fair band = benchmark +/- band width (riskModel.premiumBenchmark).
 */
import { businessModel } from '../config/businessModel'
import { riskModel } from '../config/riskModel'
import { quoteLines } from '../data'
import type { LineId } from '../types'
import type { DataContext } from './context'
import { MODEL_SOURCE } from './context'
import { figure, formatInput, input } from './figures'
import { chf, formatNumber, pct } from './format'
import type { Figure, LineEvaluation, QuoteEvaluation } from './types'

export const LINE_IDS: LineId[] = ['property', 'cyber', 'bi']

/** New stock sum insured: inventory x (1 + buffer), rounded up to CHF 10'000. */
export function recommendedStockSumInsured(stockValue: number): number {
  return Math.ceil((stockValue * (1 + riskModel.underinsurance.recommendedBuffer)) / 10_000) * 10_000
}

export function grossProfit(ctx: DataContext): Figure {
  const value = ctx.revenue.value * ctx.grossMarginRate.value
  return figure(value, 'Revenue × gross margin', `${formatInput(ctx.revenue)} × ${formatInput(ctx.grossMarginRate)}`, [
    ctx.revenue,
    ctx.grossMarginRate,
  ])
}

export function lineSumInsured(line: LineId, ctx: DataContext): Figure {
  if (line === 'property') {
    const stock = recommendedStockSumInsured(ctx.stockValue.value)
    const stockInput = input(
      'New stock sum insured',
      stock,
      'chf',
      { kind: 'model', label: `Stock value + ${pct(riskModel.underinsurance.recommendedBuffer)} buffer, rounded up` },
    )
    return figure(
      ctx.machinerySumInsured.value + stock,
      'Machinery sum insured + new stock sum insured',
      `${formatInput(ctx.machinerySumInsured)} + ${chf(stock)}`,
      [ctx.machinerySumInsured, ctx.stockValue, stockInput],
    )
  }
  if (line === 'cyber') {
    const v = riskModel.cyber.recommendedSumInsured
    return figure(v, 'Requested cyber sum insured', chf(v), [input('Requested sum insured', v, 'chf', MODEL_SOURCE)])
  }
  const gp = grossProfit(ctx)
  return figure(gp.value, 'Annual gross profit (insured for 12 months)', gp.calculation, gp.inputs)
}

export function benchmarkPremium(line: LineId, sumInsured: number, ctx: DataContext): Figure {
  const b = riskModel.premiumBenchmark
  const l = b.lines[line]
  const industry = b.industryFactors[ctx.nogaDivision] ?? b.industryFactors.default
  const size = b.sizeFactors.find((s) => ctx.headcount.value <= s.maxEmployees)?.factor ?? 1
  const value = (l.basePremium + (l.ratePerMille * sumInsured) / 1000) * industry * size
  return figure(
    value,
    '(Base premium + rate ‰ × sum insured) × industry factor × size factor',
    `(${chf(l.basePremium)} + ${formatNumber(l.ratePerMille, 1)}‰ × ${chf(sumInsured)}) × ${industry} × ${size}`,
    [
      input('Base premium', l.basePremium, 'chf', MODEL_SOURCE),
      input('Rate per CHF 1’000 sum insured', `${formatNumber(l.ratePerMille, 1)}‰`, 'text', MODEL_SOURCE),
      input('Sum insured', sumInsured, 'chf', MODEL_SOURCE),
      input(`Industry factor (NOGA ${ctx.nogaDivision})`, industry, 'factor', MODEL_SOURCE),
      input(`Size factor (${ctx.headcount.value} employees)`, size, 'factor', MODEL_SOURCE),
    ],
    `Fair band: ± ${pct(b.bandWidth)} around the benchmark, for firms of similar size, industry and sum insured.`,
  )
}

export function evaluateLines(ctx: DataContext, selected: Partial<Record<LineId, string>>): Record<LineId, LineEvaluation> {
  const out = {} as Record<LineId, LineEvaluation>
  for (const id of LINE_IDS) out[id] = evaluateLine(id, ctx, selected[id])
  return out
}

function evaluateLine(id: LineId, ctx: DataContext, selectedId: string | undefined): LineEvaluation {
  const record = quoteLines[id]
  const b = riskModel.premiumBenchmark
  const si = lineSumInsured(id, ctx)
  const bench = benchmarkPremium(id, si.value, ctx)
  const bandLow = bench.value * (1 - b.bandWidth)
  const bandHigh = bench.value * (1 + b.bandWidth)
  const totalWeight = record.criteria.reduce((s, c) => s + c.weight, 0)

  const quotes: QuoteEvaluation[] = record.quotes.map((q) => {
    const premiumValue = Math.round((bench.value * q.priceFactor) / 10) * 10
    const premium = figure(
      premiumValue,
      `Annual premium quoted by ${q.insurer}`,
      `${chf(premiumValue)} (simulated quote)`,
      [input('Quote', premiumValue, 'chf', { kind: 'quote', label: `${q.insurer} (simulated)` })],
      'Prototype: quotes are simulated relative to the benchmark. In production they come live from the insurers.',
    )
    const criteria = record.criteria.map((c) => ({ ...c, met: !!q.features[c.id] }))
    const met = criteria.filter((c) => c.met)
    const scoreValue = Math.round((met.reduce((s, c) => s + c.weight, 0) / totalWeight) * 100)
    const coverageScore = figure(
      scoreValue,
      'Sum of the weights of the criteria this quote meets (of 100)',
      met.map((c) => c.weight).join(' + ') || '0',
      criteria.map((c) => input(`${c.met ? '✓' : '✗'} ${c.label}`, c.weight, 'number', MODEL_SOURCE)),
      'Criteria and weights reflect what matters for this company’s risks. The AI checks each criterion in the policy wording.',
    )
    const commission = businessModel.commissionEnabled
      ? figure(
          premiumValue * businessModel.commissionRate,
          'Premium × commission rate',
          `${chf(premiumValue)} × ${pct(businessModel.commissionRate)}`,
          [
            input('Annual premium', premiumValue, 'chf', { kind: 'quote', label: q.insurer }),
            input('Commission rate', businessModel.commissionRate, 'pct', { kind: 'model', label: 'Business model (config)' }),
          ],
          'Paid by the insurer, included in the premium. Disclosed on every quote.',
        )
      : null
    return {
      id: q.id,
      insurer: q.insurer,
      premium,
      sumInsured: si.value,
      deductible: q.deductible ?? null,
      waitingDays: q.waitingDays ?? null,
      coverageScore,
      criteria,
      exclusions: q.exclusions,
      precondition: q.precondition,
      aboveBand: premiumValue > bandHigh,
      belowBand: premiumValue < bandLow,
      commission,
      recommended: false,
    }
  })

  // Recommended: cheapest quote not above the band with enough coverage.
  const eligible = quotes.filter((q) => !q.aboveBand && q.coverageScore.value >= b.minCoverageScore)
  const fallback = quotes.filter((q) => !q.aboveBand)
  const pool = eligible.length ? eligible : fallback.length ? fallback : quotes
  const recommended = [...pool].sort((a, b2) =>
    eligible.length ? a.premium.value - b2.premium.value : b2.coverageScore.value - a.coverageScore.value,
  )[0]
  recommended.recommended = true

  const selectedQuoteId = quotes.some((q) => q.id === selectedId) ? selectedId! : recommended.id

  return {
    id,
    label: record.label,
    riskId: record.riskId,
    coverDescription: record.coverDescription,
    sumInsured: si,
    benchmark: bench,
    bandLow,
    bandHigh,
    quotes,
    recommendedQuoteId: recommended.id,
    selectedQuoteId,
  }
}

export function selectedQuote(line: LineEvaluation): QuoteEvaluation {
  return line.quotes.find((q) => q.id === line.selectedQuoteId) ?? line.quotes[0]
}
