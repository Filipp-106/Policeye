/**
 * The seven risk assessors. Each turns the data context into a Risk with CHF figures,
 * signals, a worked calculation and treatment options. All parameters come from
 * src/config/riskModel.ts - no numbers are hard-coded here.
 */
import { riskModel } from '../config/riskModel'
import { bexio, company, getPolicy, it, payroll } from '../data'
import type { LineId } from '../types'
import { grossProfit, recommendedStockSumInsured, selectedQuote } from './benchmark'
import type { DataContext } from './context'
import { figure, formatInput, input, zero } from './figures'
import { chf, formatDate, formatNumber, pct } from './format'
import type {
  Figure,
  LineEvaluation,
  Risk,
  RiskCategory,
  RiskId,
  Signal,
  Source,
  TreatmentOption,
  TreatmentType,
  WorkedExample,
} from './types'

const M = riskModel
const model = (path: string): Source => ({ kind: 'model', label: `Risk model · ${path}` })
const CALC: Source = { kind: 'model', label: 'Calculated' }

/* ------------------------------------------------------------------ helpers */

interface OptionSpec {
  id: string
  type: TreatmentType
  label: string
  description: string
  annualCost: Figure
  residualEal: number
  residualSevere: number
  available?: boolean
  unavailableReason?: string
  line?: LineId
}

function buildOptions(specs: OptionSpec[], baselineUncoveredEal: number): { options: TreatmentOption[]; recommendedOptionId: string } {
  const { riskToleranceCHF, riskChargeRate } = M.general
  const options: TreatmentOption[] = specs.map((s) => {
    const excess = Math.max(0, s.residualSevere - riskToleranceCHF)
    const charge = riskChargeRate * excess
    const total = s.annualCost.value + s.residualEal + charge
    return {
      id: s.id,
      type: s.type,
      label: s.label,
      description: s.description,
      annualCost: s.annualCost,
      residualEal: s.residualEal,
      residualSevere: s.residualSevere,
      ealReduction: Math.max(0, baselineUncoveredEal - s.residualEal),
      totalCostOfRisk: figure(
        total,
        'Cost of the measure + remaining expected loss + risk charge on the severe case above your tolerance',
        `${chf(s.annualCost.value)} + ${chf(s.residualEal)} + ${pct(riskChargeRate)} × ${chf(excess)}`,
        [
          input('Cost of the measure per year', s.annualCost.value, 'chf', CALC),
          input('Remaining expected annual loss', s.residualEal, 'chf', CALC),
          input('Remaining severe case', s.residualSevere, 'chf', CALC),
          input('Risk tolerance', riskToleranceCHF, 'chf', model('general.riskToleranceCHF')),
          input('Risk charge rate', riskChargeRate, 'pct', model('general.riskChargeRate')),
        ],
        'The option with the lowest total annual cost of risk is recommended.',
      ),
      available: s.available ?? true,
      unavailableReason: s.unavailableReason,
      recommended: false,
      line: s.line,
    }
  })
  const best = options
    .filter((o) => o.available)
    .sort((a, b) => a.totalCostOfRisk.value - b.totalCostOfRisk.value || (a.type === 'accept' ? 1 : -1))[0]
  best.recommended = true
  return { options, recommendedOptionId: best.id }
}

function acceptOption(uncoveredEal: number, uncoveredSevere: number): OptionSpec {
  return {
    id: 'accept',
    type: 'accept',
    label: 'Accept the risk',
    description: 'Do nothing and pay losses from your own cash.',
    annualCost: zero('No measure'),
    residualEal: uncoveredEal,
    residualSevere: uncoveredSevere,
  }
}

function level(value: number, bands: Array<{ level: number; max: number }>): number {
  return (bands.find((b) => value <= b.max) ?? bands[bands.length - 1]).level
}

interface RiskCore {
  id: RiskId
  name: string
  category: RiskCategory
  headline: string
  isEstimate: boolean
  frequency: Figure
  averageLoss: Figure
  eal: Figure
  coveredShareEal: number
  severe: Figure
  coveredSevere: Figure
  coverNote: string
  signals: Signal[]
  textValues: Record<string, string>
  numbers?: Record<string, number>
  example?: WorkedExample
  cashImpact?: Figure
}

function finalize(core: RiskCore, specs: (uncoveredEal: number, uncoveredSevere: number) => OptionSpec[]): Risk {
  const coveredEal = core.eal.value * core.coveredShareEal
  const uncoveredEalValue = core.eal.value - coveredEal
  const uncoveredEal =
    core.coveredShareEal > 0
      ? figure(
          uncoveredEalValue,
          'Expected annual loss × uninsured share',
          `${chf(core.eal.value)} × ${pct(1 - core.coveredShareEal)}`,
          [input('Expected annual loss', core.eal.value, 'chf', CALC), input('Uninsured share', 1 - core.coveredShareEal, 'pct', CALC)],
        )
      : figure(uncoveredEalValue, 'Expected annual loss (no cover)', chf(uncoveredEalValue), [
          input('Expected annual loss', core.eal.value, 'chf', CALC),
        ])
  const uncoveredSevereValue = core.severe.value - core.coveredSevere.value
  const uncoveredSevere = figure(
    uncoveredSevereValue,
    'Severe case − what insurance pays',
    `${chf(core.severe.value)} − ${chf(core.coveredSevere.value)}`,
    [input('Severe case', core.severe.value, 'chf', CALC), input('Paid by insurance', core.coveredSevere.value, 'chf', CALC)],
  )
  const likelihood = level(core.frequency.value, M.matrix.likelihoodBands)
  const impact = level(uncoveredSevereValue, M.matrix.impactBands)
  const score = likelihood * impact
  const severity = score >= M.matrix.highFromScore ? 'high' : score >= M.matrix.mediumFromScore ? 'medium' : 'low'
  const { options, recommendedOptionId } = buildOptions(specs(uncoveredEalValue, uncoveredSevereValue), uncoveredEalValue)
  return {
    ...core,
    assessed: true,
    coveredEal,
    uncoveredEal,
    uncoveredSevere,
    likelihood,
    impact,
    score,
    severity,
    options,
    recommendedOptionId,
  }
}

const freqFigure = (value: number, what: string, path: string): Figure =>
  figure(value, what, `${pct(value)} per year`, [input(what, value, 'perYear', model(path))])

const ealFigure = (frequency: Figure, averageLoss: Figure): Figure =>
  figure(
    frequency.value * averageLoss.value,
    'Frequency × average loss per event',
    `${pct(frequency.value)} × ${chf(averageLoss.value)}`,
    [input('Frequency', frequency.value, 'perYear', frequency.inputs[0]?.source ?? CALC), input('Average loss per event', averageLoss.value, 'chf', CALC)],
  )

const noCover = (what = 'Not insured'): Figure => figure(0, what, chf(0), [])

/* ------------------------------------------------------- 1. Underinsurance */

export function assessUnderinsurance(ctx: DataContext, lines: Record<LineId, LineEvaluation>): Risk {
  const m = M.underinsurance
  const value = ctx.stockValue.value
  const si = ctx.stockSumInsured.value
  const rawRatio = value > 0 ? Math.min(1, si / value) : 1
  const waived = 1 - rawRatio <= m.waiverThreshold
  const ratio = waived ? 1 : rawRatio
  // Both inputs come from documents or systems, never from estimates.
  const isEstimate = false

  const frequency = freqFigure(m.frequency, 'Chance per year of damage to the stock', 'underinsurance.frequency')
  const dmg = input('Average damage share', m.averageDamageShare, 'pct', model('underinsurance.averageDamageShare'))
  const averageLoss = figure(value * m.averageDamageShare, 'Stock value × average damage share', `${formatInput(ctx.stockValue)} × ${pct(m.averageDamageShare)}`, [ctx.stockValue, dmg])
  const eal = ealFigure(frequency, averageLoss)

  const severeValue = value * m.severeDamageShare
  const severe = figure(
    severeValue,
    'Stock value × severe damage share (a fire destroys the stock)',
    `${formatInput(ctx.stockValue)} × ${pct(m.severeDamageShare)}`,
    [ctx.stockValue, input('Severe damage share', m.severeDamageShare, 'pct', model('underinsurance.severeDamageShare'))],
  )
  const coveredSevereValue = Math.min(si, severeValue * ratio)
  const ratioInput = input(
    waived ? 'Insured share (gap within waiver)' : 'Insured share = sum insured / stock value',
    ratio,
    'pct',
    CALC,
  )
  const coveredSevere = figure(
    coveredSevereValue,
    'Severe loss × insured share (at most the sum insured)',
    `${chf(severeValue)} × ${pct(ratio)}`,
    [input('Severe loss', severeValue, 'chf', CALC), ratioInput, ctx.stockSumInsured],
    waived ? undefined : 'Proportional rule (Art. 69 para. 2 VVG): the insurer pays only the insured share of any loss.',
  )

  const exLoss = value * m.exampleDamageShare
  const exPayout = Math.min(si, exLoss * ratio)
  const exGap = exLoss - exPayout
  const newSi = recommendedStockSumInsured(value)
  const propertyQuote = selectedQuote(lines.property)
  const extra = propertyQuote.premium.value - ctx.currentPropertyPremium.value

  const example: WorkedExample = {
    title: `What happens if a fire destroys ${m.exampleDamageShare === 0.5 ? 'half' : pct(m.exampleDamageShare)} of the stock`,
    rows: [
      { label: 'Stock value today', value: chf(value) },
      { label: 'Stock sum insured', value: chf(si) },
      { label: 'Insured share', value: `${chf(si)} / ${chf(value)} = ${pct(rawRatio)}` },
      { label: `Fire destroys ${pct(m.exampleDamageShare)} of the stock`, value: chf(exLoss) },
      { label: `Insurer pays ${pct(ratio)} of the loss`, value: chf(exPayout) },
      { label: 'You pay yourself', value: chf(exGap), emphasis: true },
    ],
    note: waived
      ? `The gap is ${pct(1 - rawRatio)}, within the ${pct(m.waiverThreshold)} waiver: no reduction. Before deductible.`
      : `Proportional rule, Art. 69 para. 2 VVG. Waived only if the gap is ${pct(m.waiverThreshold)} or less. Before deductible.`,
  }

  const history = bexio.inventoryHistory
  const signals: Signal[] = ctx.mode === 'getToKnow'
    ? [
        { source: ctx.stockValue.source, text: `Inventory value ${chf(value)}` },
        { source: ctx.stockSumInsured.source, text: `Stock sum insured ${chf(si)}` },
      ]
    : [
        { source: ctx.stockValue.source, text: `Inventory ${chf(value)}`, date: ctx.changeSimulated ? undefined : bexio.asOf },
        { source: ctx.stockSumInsured.source, text: `Stock sum insured ${chf(si)}, unchanged since the policy started` },
        {
          source: { kind: 'bexio', label: 'bexio · inventory history' },
          text: `Inventory grew from ${chf(history[0].value)} (${formatDate(history[0].date)}) to ${chf(value)}`,
        },
      ]

  return finalize(
    {
      id: 'underinsurance',
      name: 'Underinsured stock',
      category: 'Property',
      headline: waived ? `Stock insured for ${pct(rawRatio)} of its value (within tolerance)` : `Stock insured for only ${pct(rawRatio)} of its value`,
      isEstimate,
      frequency,
      averageLoss,
      eal,
      coveredShareEal: ratio,
      severe,
      coveredSevere,
      coverNote: waived ? 'Fully paid (gap within the 10% waiver)' : `Insurer pays only ${pct(ratio)} of any stock loss`,
      signals,
      example,
      numbers: { stockValue: value, stockSumInsured: si, newSumInsured: newSi },
      textValues: {
        variant: waived ? 'noGap' : 'gap',
        stockValue: chf(value),
        stockSumInsured: chf(si),
        insuredShare: pct(rawRatio),
        exampleLoss: chf(exLoss),
        examplePayout: chf(exPayout),
        exampleGap: chf(exGap),
        stockHistoryStart: chf(history[0].value),
        stockHistoryStartDate: formatDate(history[0].date),
        renewalDate: formatDate(ctx.renewalDate),
        noticeDeadline: formatDate(ctx.noticeDeadline),
        newSumInsured: chf(newSi),
        extraPremiumPhrase: extra >= 0 ? `for about ${chf(extra)} more per year` : `and saves about ${chf(-extra)} per year`,
      },
    },
    (uEal, uSevere) => {
      const fc = m.options.fireCompartment
      const fcSevereLoss = value * fc.severeDamageShare
      return [
        acceptOption(uEal, uSevere),
        {
          id: 'raiseSumInsured',
          type: 'transfer',
          label: `Raise the stock sum insured to ${chf(newSi)}`,
          description: `At the renewal on ${formatDate(ctx.renewalDate)}. Recommended quote: ${propertyQuote.insurer}, ${chf(propertyQuote.premium.value)} for property and contents.`,
          annualCost: figure(
            extra,
            'New property premium − current property premium',
            `${chf(propertyQuote.premium.value)} − ${chf(ctx.currentPropertyPremium.value)}`,
            [
              input('New premium (selected quote)', propertyQuote.premium.value, 'chf', { kind: 'quote', label: propertyQuote.insurer }),
              ctx.currentPropertyPremium,
            ],
          ),
          residualEal: 0,
          residualSevere: Math.max(0, severeValue - newSi),
          line: 'property',
        },
        {
          id: 'fireCompartment',
          type: 'mitigate',
          label: 'Fire detection and a separate fire compartment for timber',
          description: 'Fewer fires and smaller fires. The insurance gap stays.',
          annualCost: figure(fc.annualCost, 'Investment spread over its lifetime', chf(fc.annualCost), [
            input('Annual cost', fc.annualCost, 'chf', model('underinsurance.options.fireCompartment')),
          ]),
          residualEal: m.frequency * fc.frequencyFactor * averageLoss.value * (1 - ratio),
          residualSevere: fcSevereLoss - Math.min(si, fcSevereLoss * ratio),
        },
      ]
    },
  )
}

/* ------------------------------------------------------------------ 2. Cyber */

export function assessCyber(ctx: DataContext, lines: Record<LineId, LineEvaluation>): Risk {
  const m = M.cyber
  const g = M.general
  const known = ctx.mode === 'connected'
  const isEstimate = !known
  const revPerDay = ctx.revenue.value / g.workingDaysPerYear
  const revPerDayInput = input('Revenue per working day', revPerDay, 'chf', CALC)
  const shareInput = input('Share of revenue lost while IT is down', m.revenueAffectedShare, 'pct', model('cyber.revenueAffectedShare'))

  // Frequency: base x factors found in the IT data
  const factors: Array<{ label: string; value: number; path: string }> = []
  if (!known) factors.push({ label: 'IT security unknown', value: m.factors.unknownControls, path: 'cyber.factors.unknownControls' })
  else {
    if ((ctx.it.mfaEnabled ?? 0) < (ctx.it.mfaAccounts ?? 0)) factors.push({ label: 'No multi-factor authentication', value: m.factors.noMfa, path: 'cyber.factors.noMfa' })
    if (ctx.it.webshop) factors.push({ label: 'Webshop online', value: m.factors.webshop, path: 'cyber.factors.webshop' })
    if (ctx.it.unsupportedSystems) factors.push({ label: 'Unsupported system (Windows 10)', value: m.factors.unsupportedSystems, path: 'cyber.factors.unsupportedSystems' })
  }
  const freqValue = factors.reduce((f, x) => f * x.value, m.baseFrequency)
  const frequency = figure(
    freqValue,
    'Base frequency × risk factors found',
    [pct(m.baseFrequency), ...factors.map((f) => formatNumber(f.value, 1))].join(' × '),
    [
      input('Base frequency (small Swiss firms)', m.baseFrequency, 'perYear', model('cyber.baseFrequency')),
      ...factors.map((f) => input(f.label, f.value, 'factor', model(f.path))),
    ],
  )

  const backupMult = ctx.it.backupsTested === null ? m.unknownBackupMultiplier : ctx.it.backupsTested ? 1 : m.untestedBackupMultiplier
  const backupLabel = ctx.it.backupsTested === null ? 'Backups unknown' : ctx.it.backupsTested ? 'Backups tested' : 'Backups never tested'
  const avgDays = m.outageDaysAverage * backupMult
  const severeDays = m.outageDaysSevere * backupMult
  const lossFor = (days: number, recovery: number) => revPerDay * m.revenueAffectedShare * days + recovery

  const averageLoss = figure(
    lossFor(avgDays, m.recoveryCostAverage),
    'Revenue per day × share affected × outage days + recovery costs',
    `${chf(revPerDay)} × ${pct(m.revenueAffectedShare)} × ${formatNumber(avgDays)} days + ${chf(m.recoveryCostAverage)}`,
    [
      ctx.revenue,
      revPerDayInput,
      shareInput,
      input('Outage days (typical attack)', m.outageDaysAverage, 'days', model('cyber.outageDaysAverage')),
      input(backupLabel, backupMult, 'factor', model('cyber.untestedBackupMultiplier')),
      input('Recovery costs (forensics, restore)', m.recoveryCostAverage, 'chf', model('cyber.recoveryCostAverage')),
    ],
  )
  const eal = ealFigure(frequency, averageLoss)
  const severe = figure(
    lossFor(severeDays, m.recoveryCostSevere),
    'Revenue per day × share affected × outage days + recovery costs (bad year)',
    `${chf(revPerDay)} × ${pct(m.revenueAffectedShare)} × ${formatNumber(severeDays)} days + ${chf(m.recoveryCostSevere)}`,
    [
      revPerDayInput,
      shareInput,
      input('Outage days (severe attack)', m.outageDaysSevere, 'days', model('cyber.outageDaysSevere')),
      input(backupLabel, backupMult, 'factor', model('cyber.untestedBackupMultiplier')),
      input('Recovery costs (severe)', m.recoveryCostSevere, 'chf', model('cyber.recoveryCostSevere')),
    ],
  )

  // Options
  const quote = selectedQuote(lines.cyber)
  const basics = m.options.securityBasics
  const mitigatedFreq = m.baseFrequency * (known && ctx.it.webshop ? m.factors.webshop : 1)
  const mitAvgBi = revPerDay * m.revenueAffectedShare * m.outageDaysAverage
  const mitSevereBi = revPerDay * m.revenueAffectedShare * m.outageDaysSevere
  const mitAvg = mitAvgBi + m.recoveryCostAverage
  const mitSevere = mitSevereBi + m.recoveryCostSevere
  const has = (f: string) => quote.criteria.find((c) => c.id === f)?.met ?? false
  const deductible = quote.deductible ?? 0
  /** Uncovered part of a loss with the selected quote. */
  const residualWithQuote = (bi: number, recovery: number) => {
    const total = bi + recovery
    let uncovered = deductible + (has('interruption') ? 0 : bi)
    if (!has('ransomware')) uncovered += m.ransomwareShare * (total - uncovered)
    uncovered += Math.max(0, total - uncovered - quote.sumInsured)
    return Math.min(total, uncovered)
  }
  const mfaMissing = known ? (ctx.it.mfaEnabled ?? 0) < (ctx.it.mfaAccounts ?? 0) : true
  const basicsCost = figure(basics.annualCost, 'IT partner, one-off cost spread over 3 years', chf(basics.annualCost), [
    input('Annual cost', basics.annualCost, 'chf', model('cyber.options.securityBasics')),
  ])
  const premiumInput = input('Premium (selected quote)', quote.premium.value, 'chf', { kind: 'quote', label: quote.insurer })

  const mfaText = known ? `0 of ${ctx.it.mfaAccounts} accounts use MFA` : 'IT security not checked yet'
  const signals: Signal[] = known
    ? [
        { source: { kind: 'bexio', label: 'bexio · account 3420 Webshop sales' }, text: 'Webshop launched, new revenue account', date: bexio.webshop.launched },
        { source: { kind: 'm365', label: 'Microsoft 365' }, text: `MFA on ${it.m365.mfaEnabled} of ${it.m365.accounts} accounts, including ${it.m365.adminAccounts} admin accounts`, date: it.asOf },
        { source: { kind: 'm365', label: 'IT inventory' }, text: 'Backups on an office NAS, never tested, no off-site copy' },
        { source: { kind: 'm365', label: 'IT inventory' }, text: 'CNC control PC runs Windows 10, no security updates since 14.10.2025' },
        { source: ctx.cyberCoverSource, text: 'No cyber insurance; the property policy excludes cyber events' },
      ]
    : [
        { source: ctx.cyberCoverSource, text: 'No cyber insurance found; cyber events are excluded from the property policy' },
        { source: { kind: 'estimate', label: 'Estimate' }, text: 'IT security (MFA, backups, devices) not visible without Microsoft 365' },
      ]

  return finalize(
    {
      id: 'cyber',
      name: 'Cyber attack',
      category: 'Cyber',
      headline: known ? 'Webshop live, no cyber cover, no MFA, backups untested' : 'No cyber cover found in your documents',
      isEstimate,
      frequency,
      averageLoss,
      eal,
      coveredShareEal: ctx.hasCyberCover ? 1 : 0,
      severe,
      coveredSevere: noCover('No cyber insurance'),
      coverNote: 'Not insured: no cyber policy, property policy excludes cyber',
      signals,
      textValues: {
        customerRecords: formatNumber(ctx.customerRecords ?? 0),
        m365Accounts: formatNumber(ctx.it.mfaAccounts ?? 0),
        webshopLaunch: formatDate(bexio.webshop.launched),
        outageDays: formatNumber(avgDays),
        averageLoss: chf(averageLoss.value),
        severeLoss: chf(severe.value),
        mitigationCost: chf(basics.annualCost),
        revenue: chf(ctx.revenue.value),
        mfaText,
      },
    },
    (uEal, uSevere) => [
      acceptOption(uEal, uSevere),
      {
        id: 'securityBasics',
        type: 'mitigate',
        label: 'Fix the security basics',
        description: 'Turn on MFA, test off-site backups, replace the unsupported CNC PC.',
        annualCost: basicsCost,
        residualEal: mitigatedFreq * mitAvg,
        residualSevere: mitSevere,
      },
      {
        id: 'insuranceOnly',
        type: 'transfer',
        label: `Cyber insurance only (${chf(quote.sumInsured)})`,
        description: `${quote.insurer}, deductible ${chf(deductible)}.`,
        annualCost: figure(quote.premium.value, 'Annual premium', chf(quote.premium.value), [premiumInput]),
        residualEal: freqValue * residualWithQuote(averageLoss.value - m.recoveryCostAverage, m.recoveryCostAverage),
        residualSevere: residualWithQuote(severe.value - m.recoveryCostSevere, m.recoveryCostSevere),
        available: !mfaMissing,
        unavailableReason: known
          ? 'Not available: all three insurers require multi-factor authentication before they offer cover.'
          : 'Insurers will require multi-factor authentication. Not verified yet.',
        line: 'cyber',
      },
      {
        id: 'basicsPlusInsurance',
        type: 'combined',
        label: 'Fix the basics, then insure the rest',
        description: `Security basics plus cyber insurance from ${quote.insurer} (${chf(quote.sumInsured)}, deductible ${chf(deductible)}), with a 24/7 incident hotline.`,
        annualCost: figure(
          basics.annualCost + quote.premium.value,
          'Security basics + annual premium',
          `${chf(basics.annualCost)} + ${chf(quote.premium.value)}`,
          [input('Security basics', basics.annualCost, 'chf', model('cyber.options.securityBasics')), premiumInput],
        ),
        residualEal: mitigatedFreq * residualWithQuote(mitAvgBi, m.recoveryCostAverage),
        residualSevere: residualWithQuote(mitSevereBi, m.recoveryCostSevere),
        line: 'cyber',
      },
    ],
  )
}

/* ------------------------------------------------ 3. Business interruption */

export function assessBusinessInterruption(ctx: DataContext, lines: Record<LineId, LineEvaluation>): Risk {
  const m = M.businessInterruption
  const g = M.general
  const isEstimate = ctx.mode === 'getToKnow'
  const gp = grossProfit(ctx)
  const gpPerDay = gp.value / g.workingDaysPerYear
  const share = ctx.cncProductionShare.value
  const perDay = gpPerDay * share
  const gpDayInput = input('Gross profit per working day', gpPerDay, 'chf', CALC)

  const frequency = freqFigure(m.frequency, 'Chance per year of a stop longer than one week', 'businessInterruption.frequency')
  const averageLoss = figure(
    perDay * m.downtimeDaysAverage,
    'Gross profit per day × share on the CNC × downtime days',
    `${chf(gpPerDay)} × ${pct(share)} × ${m.downtimeDaysAverage} days`,
    [ctx.revenue, ctx.grossMarginRate, gpDayInput, ctx.cncProductionShare, input('Downtime (typical breakdown)', m.downtimeDaysAverage, 'days', model('businessInterruption.downtimeDaysAverage'))],
  )
  const eal = ealFigure(frequency, averageLoss)
  const severe = figure(
    perDay * m.downtimeDaysSevere,
    'Gross profit per day × share on the CNC × downtime days (fire, total loss)',
    `${chf(gpPerDay)} × ${pct(share)} × ${m.downtimeDaysSevere} days`,
    [gpDayInput, ctx.cncProductionShare, input('Downtime (severe case)', m.downtimeDaysSevere, 'days', model('businessInterruption.downtimeDaysSevere'))],
  )
  const covered = ctx.hasBiCover
  const coveredSevere = covered
    ? figure(severe.value, 'Covered by your business interruption policy', chf(severe.value), [])
    : noCover('No business interruption cover')

  const quote = selectedQuote(lines.bi)
  const waiting = quote.waitingDays ?? 0
  const coversBreakdown = quote.criteria.find((c) => c.id === 'machineryBreakdown')?.met ?? false
  const waitLossAvg = perDay * Math.min(waiting, m.downtimeDaysAverage)
  const residualAvg = coversBreakdown
    ? waitLossAvg
    : m.machineryBreakdownShare * averageLoss.value + (1 - m.machineryBreakdownShare) * waitLossAvg
  const mp = m.options.maintenanceAndPartner

  const signals: Signal[] = isEstimate
    ? [
        { source: ctx.biCoverSource, text: covered ? 'Business interruption cover found' : 'Business interruption: not insured' },
        { source: { kind: 'document', label: 'Inventory list' }, text: 'One CNC machining centre, replacement value CHF 240’000' },
        { source: ctx.revenue.source, text: `Gross profit estimated at ${chf(gp.value)} per year` },
      ]
    : [
        { source: { kind: 'bexio', label: 'bexio · fixed assets' }, text: `1 CNC machining centre (replacement value ${chf(bexio.fixedAssets[0].replacementValue)}) runs ${pct(share)} of production` },
        { source: ctx.biCoverSource, text: 'No business interruption cover in any of the 4 policies' },
        { source: { kind: 'bexio', label: 'bexio · income statement' }, text: `Gross profit ${chf(gp.value)} per year (${pct(ctx.grossMarginRate.value)} margin)` },
      ]

  return finalize(
    {
      id: 'businessInterruption',
      name: 'Business interruption',
      category: 'Operations',
      headline: covered ? 'Business interruption cover in place' : `No interruption cover, one CNC runs ${pct(share)} of production`,
      isEstimate,
      frequency,
      averageLoss,
      eal,
      coveredShareEal: covered ? 1 : 0,
      severe,
      coveredSevere,
      coverNote: covered ? 'Covered by your business interruption policy' : 'Not insured: property cover pays the machine, not the lost profit',
      signals,
      textValues: {
        variant: covered ? 'noGap' : 'gap',
        cncShare: pct(share),
        grossProfitPerDay: chf(perDay),
        downtimeDays: formatNumber(m.downtimeDaysAverage),
        severeDays: formatNumber(m.downtimeDaysSevere),
        averageLoss: chf(averageLoss.value),
        severeLoss: chf(severe.value),
        grossProfit: chf(gp.value),
      },
    },
    (uEal, uSevere) => [
      acceptOption(uEal, uSevere),
      {
        id: 'maintenancePartner',
        type: 'mitigate',
        label: 'Maintenance contract and a partner workshop',
        description: 'Faster repairs, and a partner can take over CNC jobs while the machine is down.',
        annualCost: figure(mp.annualCost, 'Annual cost', chf(mp.annualCost), [input('Annual cost', mp.annualCost, 'chf', model('businessInterruption.options.maintenanceAndPartner'))]),
        residualEal: covered ? 0 : eal.value * mp.downtimeFactor,
        residualSevere: covered ? 0 : severe.value * mp.downtimeFactor,
      },
      {
        id: 'biInsurance',
        type: 'transfer',
        label: 'Business interruption insurance',
        description: `${quote.insurer}: 12 months, waiting period ${waiting} ${waiting === 1 ? 'day' : 'days'}${coversBreakdown ? ', includes machinery breakdown' : ', excludes machinery breakdown'}.`,
        annualCost: figure(quote.premium.value, 'Annual premium', chf(quote.premium.value), [
          input('Premium (selected quote)', quote.premium.value, 'chf', { kind: 'quote', label: quote.insurer }),
        ]),
        residualEal: m.frequency * residualAvg,
        residualSevere: perDay * waiting,
        line: 'bi',
      },
    ],
  )
}

/* ------------------------------------------------------- 4. Payroll growth */

export function assessPayroll(ctx: DataContext): Risk {
  const m = M.payroll
  const isEstimate = ctx.mode === 'getToKnow'
  const gap = Math.max(0, ctx.annualPayroll.value - ctx.declaredPayroll.value)
  const uninsured = Math.max(0, ctx.headcount.value - ctx.declaredHeadcount.value)
  const monthly = (ctx.newHireMonthlySalary.value * 13) / 12
  const monthlyInput = input('Monthly salary incl. 13th salary', monthly, 'chf', CALC)
  const benefitInput = input('Sickness benefit (share of salary)', m.benefitRate, 'pct', model('payroll.benefitRate'))
  const uninsuredInput = input('Employees without sickness cover', uninsured, 'number', CALC)

  const frequency = figure(
    uninsured * m.longSicknessProbability,
    'Uninsured employees × chance of long sickness per employee',
    `${uninsured} × ${pct(m.longSicknessProbability)}`,
    [ctx.headcount, ctx.declaredHeadcount, uninsuredInput, input('Chance of sickness > 30 days per employee', m.longSicknessProbability, 'perYear', model('payroll.longSicknessProbability'))],
  )
  const averageLoss = figure(
    m.benefitRate * monthly * m.averageSicknessMonths,
    'Benefit rate × monthly salary × months sick',
    `${pct(m.benefitRate)} × ${chf(monthly)} × ${m.averageSicknessMonths} months`,
    [ctx.newHireMonthlySalary, monthlyInput, benefitInput, input('Average duration', m.averageSicknessMonths, 'months', model('payroll.averageSicknessMonths'))],
  )
  const eal = ealFigure(frequency, averageLoss)
  const severeValue = uninsured > 0 ? m.benefitRate * monthly * m.severeSicknessMonths : 0
  const severe = figure(
    severeValue,
    'One uninsured employee sick for 730 days: benefit rate × monthly salary × 24 months',
    `${pct(m.benefitRate)} × ${chf(monthly)} × ${m.severeSicknessMonths} months`,
    [monthlyInput, benefitInput, input('Duration (maximum)', m.severeSicknessMonths, 'months', model('payroll.severeSicknessMonths'))],
  )
  const rates = m.uvgPremiumRate + m.ktgPremiumRate
  const cashImpact = figure(
    gap * rates,
    'Payroll gap × (UVG rate + KTG rate)',
    `${chf(gap)} × (${pct(m.uvgPremiumRate, 1)} + ${pct(m.ktgPremiumRate, 1)})`,
    [ctx.annualPayroll, ctx.declaredPayroll, input('UVG premium rate', m.uvgPremiumRate, 'pct', model('payroll.uvgPremiumRate')), input('KTG premium rate', m.ktgPremiumRate, 'pct', model('payroll.ktgPremiumRate'))],
    'Not a loss: the premium is owed anyway. But it is charged retroactively at the next payroll audit, often unbudgeted.',
  )
  const fixCost = gap * m.ktgPremiumRate

  const ktg = getPolicy('ktg')
  const signals: Signal[] = isEstimate
    ? [
        { source: ctx.declaredPayroll.source, text: `Declared payroll ${chf(ctx.declaredPayroll.value)}, ${ctx.declaredHeadcount.value} insured persons` },
        { source: ctx.headcount.source, text: `${ctx.headcount.value} employees today` },
        { source: ctx.annualPayroll.source, text: `Payroll estimated at ${chf(ctx.annualPayroll.value)}` },
      ]
    : [
        {
          source: ctx.headcount.source,
          text: `Headcount ${payroll.headcountHistory[0].headcount} → ${ctx.headcount.value} since ${formatDate(payroll.headcountHistory[0].date)}`,
        },
        { source: ctx.annualPayroll.source, text: `Annual payroll ${chf(ctx.annualPayroll.value)}` },
        { source: { kind: 'policies', label: `KTG ${ktg.policyNumber} (${ktg.insurer})` }, text: `Declared payroll ${chf(ctx.declaredPayroll.value)}, ${ctx.declaredHeadcount.value} insured persons named` },
        { source: { kind: 'policies', label: 'Suva UVG' }, text: `Provisional payroll ${chf(ctx.declaredPayroll.value)}: accidents covered by law, premium settled later` },
      ]

  return finalize(
    {
      id: 'payroll',
      name: 'Payroll growth not declared',
      category: 'People',
      headline:
        uninsured > 0
          ? `${uninsured} employees without sickness benefit cover`
          : gap > 0
            ? 'Payroll above the declared amount'
            : 'Payroll declaration up to date',
      isEstimate,
      frequency,
      averageLoss,
      eal,
      coveredShareEal: 0,
      severe,
      coveredSevere: noCover('Not covered for undeclared employees'),
      coverNote: 'Accidents covered by Suva; sickness benefit missing for new employees',
      signals,
      cashImpact,
      textValues: {
        variant: uninsured > 0 ? 'gap' : 'noGap',
        declaredHeadcount: formatNumber(ctx.declaredHeadcount.value),
        headcount: formatNumber(ctx.headcount.value),
        declaredPayroll: chf(ctx.declaredPayroll.value),
        annualPayroll: chf(ctx.annualPayroll.value),
        uninsuredEmployees: formatNumber(uninsured),
        severeLoss: chf(severeValue),
        cashImpact: chf(cashImpact.value),
        fixCost: chf(fixCost),
      },
    },
    (uEal, uSevere) => [
      acceptOption(uEal, uSevere),
      {
        id: 'updateDeclaration',
        type: 'transfer',
        label: 'Update the payroll declaration',
        description: `Report ${uninsured} new ${uninsured === 1 ? 'employee' : 'employees'} and the new payroll to the KTG insurer and Suva now.`,
        annualCost: figure(fixCost, 'Payroll gap × KTG premium rate (the UVG premium is owed by law anyway)', `${chf(gap)} × ${pct(m.ktgPremiumRate, 1)}`, [
          input('Payroll gap', gap, 'chf', CALC),
          input('KTG premium rate', m.ktgPremiumRate, 'pct', model('payroll.ktgPremiumRate')),
        ]),
        residualEal: 0,
        residualSevere: 0,
      },
    ],
  )
}

/* ---------------------------------------------------- 5. Internal control */

export function assessInternalControl(ctx: DataContext): Risk | null {
  if (!ctx.supplierPayments) return null
  const m = M.internalControl
  const vol = ctx.supplierPayments
  const frequency = freqFigure(m.frequency, 'Chance per year of payment fraud or a costly error', 'internalControl.frequency')
  const averageLoss = figure(vol.value * m.averageLossShare, 'Supplier payments × average loss share', `${formatInput(vol)} × ${pct(m.averageLossShare, 1)}`, [
    vol,
    input('Average loss share', m.averageLossShare, 'pct', model('internalControl.averageLossShare')),
  ])
  const eal = ealFigure(frequency, averageLoss)
  const severe = figure(vol.value * m.severeLossShare, 'Supplier payments × severe loss share (fake bank details on large invoices)', `${formatInput(vol)} × ${pct(m.severeLossShare)}`, [
    vol,
    input('Severe loss share', m.severeLossShare, 'pct', model('internalControl.severeLossShare')),
  ])
  const fe = m.options.fourEyes
  const crime = m.options.crimeInsurance
  const sp = bexio.supplierPayments

  return finalize(
    {
      id: 'internalControl',
      name: 'No four-eyes principle',
      category: 'Finance',
      headline: 'One person approves and pays all supplier invoices',
      isEstimate: false,
      frequency,
      averageLoss,
      eal,
      coveredShareEal: 0,
      severe,
      coveredSevere: noCover('No crime or fidelity insurance'),
      coverNote: 'Not insured: no crime or fidelity cover',
      signals: [
        { source: { kind: 'bexio', label: 'bexio · supplier payments' }, text: `${sp.count12m} payments in 12 months, all approved and released by the same user (${sp.approvedBy})` },
        { source: { kind: 'bexio', label: 'bexio · supplier payments' }, text: `${chf(sp.volume12m)} per year, largest single payment ${chf(sp.largestPayment)}` },
      ],
      textValues: {
        paymentCount: formatNumber(sp.count12m),
        supplierPayments: chf(vol.value),
        severeLoss: chf(severe.value),
      },
    },
    (uEal, uSevere) => [
      acceptOption(uEal, uSevere),
      {
        id: 'fourEyes',
        type: 'control',
        label: 'Four-eyes principle in bexio',
        description: 'The owner releases every payment above CHF 5’000. About 15 minutes a week.',
        annualCost: figure(fe.annualCost, 'Owner’s time, about 15 minutes a week', chf(fe.annualCost), [input('Annual cost', fe.annualCost, 'chf', model('internalControl.options.fourEyes'))]),
        residualEal: eal.value * fe.lossFactor,
        residualSevere: severe.value * fe.lossFactor,
      },
      {
        id: 'crimeInsurance',
        type: 'transfer',
        label: 'Crime and fidelity insurance',
        description: `Estimated premium, deductible ${chf(crime.deductible)}. Pays after the loss, does not prevent it.`,
        annualCost: figure(crime.annualCost, 'Estimated annual premium', chf(crime.annualCost), [input('Estimated premium', crime.annualCost, 'chf', model('internalControl.options.crimeInsurance'))]),
        residualEal: m.frequency * crime.deductible,
        residualSevere: crime.deductible,
      },
    ],
  )
}

/* ------------------------------------------------------------ 6. Key person */

export function assessKeyPerson(ctx: DataContext): Risk | null {
  if (!ctx.top3CustomerShare || ctx.grossProfitFromBexio === null) return null
  const m = M.keyPerson
  const gp = ctx.grossProfitFromBexio
  const monthly = (gp * ctx.top3CustomerShare.value * m.keyAccountLossShare) / 12
  const gpInput = input('Gross profit per year', gp, 'chf', { kind: 'bexio', label: 'bexio · income statement' })
  const lossShareInput = input('Share of key-account profit lost', m.keyAccountLossShare, 'pct', model('keyPerson.keyAccountLossShare'))
  const monthlyInput = input('Gross profit at risk per month', monthly, 'chf', CALC)
  const frequency = freqFigure(m.frequency, 'Chance per year the owner cannot work for 3+ months', 'keyPerson.frequency')
  const averageLoss = figure(
    monthly * m.absenceMonthsAverage,
    'Gross profit × top-3 share × loss share / 12 × months away',
    `${chf(gp)} × ${pct(ctx.top3CustomerShare.value)} × ${pct(m.keyAccountLossShare)} / 12 × ${m.absenceMonthsAverage} months`,
    [gpInput, ctx.top3CustomerShare, lossShareInput, monthlyInput, input('Months away (typical)', m.absenceMonthsAverage, 'months', model('keyPerson.absenceMonthsAverage'))],
  )
  const eal = ealFigure(frequency, averageLoss)
  const severe = figure(
    monthly * m.absenceMonthsSevere,
    'Gross profit at risk per month × months away (severe case)',
    `${chf(monthly)} × ${m.absenceMonthsSevere} months`,
    [monthlyInput, input('Months away (severe)', m.absenceMonthsSevere, 'months', model('keyPerson.absenceMonthsSevere'))],
  )
  const dep = m.options.deputy
  const kpi = m.options.keyPersonInsurance

  return finalize(
    {
      id: 'keyPerson',
      name: 'Key person dependency',
      category: 'People',
      headline: `Owner holds all key relationships (${pct(ctx.top3CustomerShare.value)} of revenue)`,
      isEstimate: false,
      frequency,
      averageLoss,
      eal,
      coveredShareEal: 0,
      severe,
      coveredSevere: noCover('Not insured'),
      coverNote: 'Not insured: UVG covers the owner’s salary, not the lost business',
      signals: [
        { source: { kind: 'bexio', label: 'bexio · customer revenue' }, text: `Top 3 customers = ${pct(bexio.customers.top3Share)} of revenue, all managed by ${bexio.customers.relationshipOwner}` },
        { source: { kind: 'bexio', label: 'bexio · contacts' }, text: `${pct(bexio.customers.contactsLinkedToOwnerOnly)} of customer and supplier contacts linked to the owner only` },
      ],
      textValues: {
        top3Share: pct(ctx.top3CustomerShare.value),
        contactsShare: pct(bexio.customers.contactsLinkedToOwnerOnly),
        owner: company.owner,
        monthlyLoss: chf(monthly),
        mitigationCost: chf(dep.annualCost),
        severeLoss: chf(severe.value),
      },
    },
    (uEal, uSevere) => [
      acceptOption(uEal, uSevere),
      {
        id: 'deputy',
        type: 'mitigate',
        label: 'Deputy for key accounts, contacts documented',
        description: 'The foreman meets the top 3 customers; all contacts and agreements are in bexio.',
        annualCost: figure(dep.annualCost, 'Time cost per year', chf(dep.annualCost), [input('Annual cost', dep.annualCost, 'chf', model('keyPerson.options.deputy'))]),
        residualEal: eal.value * dep.lossFactor,
        residualSevere: severe.value * dep.lossFactor,
      },
      {
        id: 'keyPersonInsurance',
        type: 'transfer',
        label: `Key person insurance (${chf(kpi.lumpSum)} lump sum)`,
        description: 'Pays a lump sum if the owner cannot work. Does not keep the customers.',
        annualCost: figure(kpi.annualCost, 'Estimated annual premium', chf(kpi.annualCost), [input('Estimated premium', kpi.annualCost, 'chf', model('keyPerson.options.keyPersonInsurance'))]),
        residualEal: m.frequency * Math.max(0, averageLoss.value - kpi.lumpSum),
        residualSevere: Math.max(0, severe.value - kpi.lumpSum),
      },
    ],
  )
}

/* ------------------------------------------------------- 7. Data protection */

export function assessDataProtection(ctx: DataContext): Risk | null {
  if (ctx.privacyNotice === null || ctx.customerRecords === null) return null
  const m = M.dataProtection
  const frequency = freqFigure(m.frequency, 'Chance per year of a complaint, breach or FDPIC inquiry', 'dataProtection.frequency')
  const averageLoss = figure(m.averageCost, 'Legal advice and customer notification', chf(m.averageCost), [
    input('Average cost per case', m.averageCost, 'chf', model('dataProtection.averageCost')),
  ])
  const eal = ealFigure(frequency, averageLoss)
  const severe = figure(m.severeCost, 'Breach of all customer records: notifications, legal costs', chf(m.severeCost), [
    input('Severe case', m.severeCost, 'chf', model('dataProtection.severeCost')),
    input('Customer records in the webshop', ctx.customerRecords, 'number', { kind: 'm365', label: 'IT inventory · webshop' }),
  ])
  const pn = m.options.privacyNotice

  return finalize(
    {
      id: 'dataProtection',
      name: 'Data protection (nDSG)',
      category: 'Compliance',
      headline: `Webshop stores data of ${formatNumber(ctx.customerRecords)} customers, no privacy notice`,
      isEstimate: false,
      frequency,
      averageLoss,
      eal,
      coveredShareEal: 0,
      severe,
      coveredSevere: noCover('Liability policy excludes data protection'),
      coverNote: 'Not insured: liability policy excludes data protection; fines are never insurable',
      signals: [
        { source: { kind: 'm365', label: 'IT inventory · webshop' }, text: `Collects ${it.webshop.collects.join(', ').toLowerCase()} of ${formatNumber(it.webshop.customerRecords)} customers` },
        { source: { kind: 'm365', label: 'Website check' }, text: 'No privacy notice found (nDSG Art. 19)' },
        { source: { kind: 'policies', label: `Liability ${getPolicy('liability').policyNumber}` }, text: 'Excludes data protection violations' },
      ],
      textValues: {
        customerRecords: formatNumber(ctx.customerRecords),
        mitigationCost: chf(pn.annualCost),
      },
    },
    (uEal, uSevere) => [
      acceptOption(uEal, uSevere),
      {
        id: 'privacyNotice',
        type: 'mitigate',
        label: 'Privacy notice and record of processing',
        description: 'About one day with a template, reviewed by a lawyer every 3 years.',
        annualCost: figure(pn.annualCost, 'Template and lawyer review, spread over 3 years', chf(pn.annualCost), [input('Annual cost', pn.annualCost, 'chf', model('dataProtection.options.privacyNotice'))]),
        residualEal: m.frequency * pn.frequencyFactor * m.averageCost,
        residualSevere: pn.severeCost,
      },
    ],
  )
}

export const RISK_META: Record<RiskId, { name: string; category: RiskCategory }> = {
  underinsurance: { name: 'Underinsured stock', category: 'Property' },
  cyber: { name: 'Cyber attack', category: 'Cyber' },
  businessInterruption: { name: 'Business interruption', category: 'Operations' },
  payroll: { name: 'Payroll growth not declared', category: 'People' },
  internalControl: { name: 'No four-eyes principle', category: 'Finance' },
  keyPerson: { name: 'Key person dependency', category: 'People' },
  dataProtection: { name: 'Data protection (nDSG)', category: 'Compliance' },
}
