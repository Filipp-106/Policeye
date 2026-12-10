import { ArrowRight, CircleSlash, Lock, Sparkles } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FigureValue, SourceIcon } from '../components/FigureValue'
import { AdvisorReportHint, HighExposureWarning } from '../components/HighExposure'
import { InventoryChart } from '../components/InventoryChart'
import { NoDataYet } from '../components/NoDataYet'
import { SeverityBadge, SignOffStatus } from '../components/risk'
import { SignOffPanel } from '../components/SignOffPanel'
import { Badge, ButtonLink, Card, PageHeader, SectionLabel, StatTile, cx } from '../components/ui'
import { riskModel } from '../config/riskModel'
import { chf, formatDate, pct } from '../logic/format'
import type { Figure, InputFormat, Risk, TreatmentOption, TreatmentType } from '../logic/types'
import { ai } from '../services/ai'
import { useDemo } from '../state/DemoState'
import { useAssessment } from '../state/useAssessment'
import { useReview } from '../state/useReview'

const TYPE_LABEL: Record<TreatmentType, string> = {
  accept: 'Accept',
  mitigate: 'Mitigate',
  control: 'Internal control',
  transfer: 'Transfer',
  combined: 'Mitigate + transfer',
  update: 'Update',
}

export function RiskDetail() {
  const { riskId } = useParams()
  const { setLastRisk } = useDemo()
  const a = useAssessment()
  const risk = a?.risks.find((r) => r.id === riskId)

  useEffect(() => {
    if (risk) setLastRisk(risk.id)
  }, [risk, setLastRisk])

  if (!a) return <NoDataYet step="03" label="Treat" />

  const locked = a.locked.find((l) => l.id === riskId)
  const rank = risk ? a.risks.indexOf(risk) + 1 : 0

  return (
    <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
      <RiskNav current={riskId} />
      <div className="min-w-0">
        {risk ? (
          <RiskBody key={risk.id} risk={risk} rank={rank} mode={a.mode} />
        ) : locked ? (
          <div className="animate-fade-in">
            <PageHeader number="03" label={`Treat · ${locked.category}`} title={locked.name} subtitle={locked.lockedReason} />
            <Card tone="blue" className="flex items-center justify-between gap-4 p-6">
              <div className="flex items-center gap-3 text-navy">
                <Lock className="h-5 w-5 text-accent" /> This check needs connected systems.
              </div>
              <ButtonLink to="/connect">
                Connect your systems <ArrowRight className="h-4 w-4" />
              </ButtonLink>
            </Card>
          </div>
        ) : (
          <PageHeader number="03" label="Treat" title="Risk not found." />
        )}
      </div>
    </div>
  )
}

function RiskNav({ current }: { current?: string }) {
  const a = useAssessment()
  if (!a) return null
  return (
    <nav aria-label="All risks" className="lg:sticky lg:top-24 lg:self-start">
      <SectionLabel className="mb-3">All risks</SectionLabel>
      <ol className="space-y-0.5">
        {a.risks.map((r, i) => (
          <li key={r.id}>
            <Link
              to={`/risks/${r.id}`}
              className={cx(
                'flex items-center gap-2.5 rounded-[2px] px-2.5 py-2 text-[13px] transition-colors',
                r.id === current ? 'bg-card font-semibold text-navy' : 'text-body hover:bg-white hover:text-navy',
              )}
            >
              <span className="num w-4 text-[11px] font-bold text-sky">{i + 1}</span>
              <span
                className={cx(
                  'h-2 w-2 shrink-0 rounded-full',
                  r.severity === 'high' ? 'bg-high' : r.severity === 'medium' ? 'bg-medium' : 'bg-low',
                )}
                aria-label={r.severity}
              />
              <span className="min-w-0 truncate">{r.name}</span>
            </Link>
          </li>
        ))}
        {a.locked.map((r) => (
          <li key={r.id}>
            <Link
              to={`/risks/${r.id}`}
              className={cx(
                'flex items-center gap-2.5 rounded-[2px] px-2.5 py-2 text-[13px] text-muted transition-colors hover:text-navy',
                r.id === current && 'bg-card',
              )}
            >
              <Lock className="ml-0.5 h-3 w-3 shrink-0 text-sky" />
              <span className="min-w-0 truncate">{r.name}</span>
            </Link>
          </li>
        ))}
      </ol>
      <Link to="/dashboard" className="mt-4 inline-block px-2.5 text-[13px] font-semibold text-accent hover:text-navy">
        ← Back to dashboard
      </Link>
    </nav>
  )
}

function RiskBody({ risk, rank, mode }: { risk: Risk; rank: number; mode: 'getToKnow' | 'connected' | 'none' }) {
  const { state } = useDemo()
  const high = useReview().highExposureFor(risk.id)
  const explanation = ai.explainRisk(risk, mode)
  const recommended = risk.options.find((o) => o.id === risk.recommendedOptionId)!
  const lb = riskModel.matrix.likelihoodBands.find((b) => b.level === risk.likelihood)?.label
  const ib = riskModel.matrix.impactBands.find((b) => b.level === risk.impact)?.label

  return (
    <div className="animate-fade-in">
      <PageHeader
        number="03"
        label={`Treat · Risk ${rank} · ${risk.category}`}
        title={risk.name}
        subtitle={risk.headline}
        actions={
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              {risk.isEstimate && <Badge tone="outline">Includes estimates</Badge>}
              <SeverityBadge severity={risk.severity} />
            </div>
            <span className="text-[12px] text-muted">
              Likelihood: {lb} · Impact: {ib}
            </span>
          </div>
        }
      />

      {/* High uncovered exposure: warning first, then the measures, then the calm hint at the bottom */}
      {high && <HighExposureWarning exposure={high} className="mb-6" />}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Expected loss / year" value={<FigureValue figure={risk.eal} />} caption="Frequency × average loss" />
        <StatTile label="Severe case" value={<FigureValue figure={risk.severe} />} caption="A bad year, about 1 in 20" />
        <StatTile label="Insurance pays" value={<FigureValue figure={risk.coveredSevere} />} caption={risk.coverNote} />
        <StatTile tone="navy" label="You pay" value={<FigureValue figure={risk.uncoveredSevere} />} caption="In a bad year, today" />
      </section>

      <section className="mt-8 grid gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <Card className="p-5">
            <SectionLabel className="mb-3">Why we flagged this</SectionLabel>
            <ul className="divide-y divide-line">
              {risk.signals.map((s, i) => (
                <li key={i} className="flex gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span
                    className={cx(
                      'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center',
                      s.source.kind === 'estimate' ? 'bg-medium-bg text-medium' : 'bg-card text-accent',
                    )}
                  >
                    <SourceIcon kind={s.source.kind} className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[14px] text-navy">{s.text}</div>
                    <div className="text-[12px] text-muted">
                      {s.source.label}
                      {s.date && ` · ${formatDate(s.date)}`}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card tone="blue" className="p-5">
            <div className="mb-2 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" aria-hidden />
              <SectionLabel>Policeye AI explains</SectionLabel>
            </div>
            <p className="text-[15px] leading-relaxed text-navy">{explanation}</p>
            <p className="mt-3 text-[11px] text-body">Written by Policeye AI. The CHF figures come from fixed rules, not from the AI.</p>
          </Card>

          {risk.id === 'underinsurance' && mode === 'connected' && (
            <Card className="p-5">
              <SectionLabel className="mb-1">The business changes. The cover doesn’t.</SectionLabel>
              <p className="mb-3 text-[13px] text-body">Inventory in bexio against the stock sum insured in your policy.</p>
              <InventoryChart
                sumInsured={risk.numbers?.stockSumInsured ?? 0}
                today={state.changeSimulated ? risk.numbers?.stockValue : undefined}
              />
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {risk.example && (
            <Card tone="navy" className="p-5">
              <div className="label-caps mb-3 text-sky">{risk.example.title}</div>
              <table className="num w-full text-[14px]">
                <tbody>
                  {risk.example.rows.map((row) => (
                    <tr key={row.label} className={cx('border-b border-white/10', row.emphasis && 'border-0')}>
                      <td className={cx('py-2 pr-4', row.emphasis ? 'pt-3 font-bold text-white' : 'text-sky')}>{row.label}</td>
                      <td className={cx('py-2 text-right', row.emphasis ? 'pt-3 text-[24px] font-bold text-white' : 'text-white')}>
                        {row.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {risk.example.note && <p className="mt-3 text-[12px] text-sky">{risk.example.note}</p>}
            </Card>
          )}

          <Card className="p-5">
            <SectionLabel className="mb-3">How we calculated this</SectionLabel>
            <div className="divide-y divide-line">
              <CalcRow label="Frequency" figure={risk.frequency} format="perYear" />
              <CalcRow label="Average loss per event" figure={risk.averageLoss} />
              <CalcRow label="Expected loss per year" figure={risk.eal} strong />
              <CalcRow label="Severe case (1 in 20)" figure={risk.severe} strong />
              <CalcRow label="Paid by insurance" figure={risk.coveredSevere} />
              <CalcRow label="You pay in a bad year" figure={risk.uncoveredSevere} strong />
            </div>
            <p className="mt-3 text-[12px] text-muted">Click a figure to see every input and where it comes from.</p>
          </Card>

          {risk.cashImpact && (
            <Card tone="blue" className="p-5">
              <SectionLabel className="mb-2">Also: cash impact at the next payroll audit</SectionLabel>
              <div className="text-[26px] font-bold text-navy">
                <FigureValue figure={risk.cashImpact} />
              </div>
              <p className="mt-1 text-[13px] text-body">{risk.cashImpact.note}</p>
            </Card>
          )}
        </div>
      </section>

      <section className="mt-10">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <SectionLabel className="mb-1">Treatment options</SectionLabel>
            <h2 className="text-[22px] font-bold">
              Recommended: {recommended.label}
            </h2>
          </div>
          <SignOffStatus riskId={risk.id} />
        </div>
        <OptionsTable risk={risk} />
        <p className="mt-3 max-w-4xl text-[12px] leading-relaxed text-muted">
          Recommended = the lowest total annual cost of risk: cost of the measure + remaining expected loss +{' '}
          {pct(riskModel.general.riskChargeRate)} of the remaining severe case above your risk tolerance of{' '}
          {chf(riskModel.general.riskToleranceCHF)} (the most you can pay from your own cash). Rules and values: src/config/riskModel.ts.
        </p>
      </section>

      <section className="mt-8">
        <SignOffPanel signOffKey={risk.id} subject={`Recommendation: ${recommended.label}`} />
        {high && <AdvisorReportHint className="mt-4" />}
      </section>
    </div>
  )
}

function CalcRow({ label, figure, format = 'chf', strong }: { label: string; figure: Figure; format?: InputFormat; strong?: boolean }) {
  return (
    <div className="grid grid-cols-[150px_1fr_auto] items-baseline gap-4 py-2.5 first:pt-0">
      <div className={cx('text-[13px]', strong ? 'font-semibold text-navy' : 'text-body')}>{label}</div>
      <div className="min-w-0">
        <div className="text-[12px] text-muted">{figure.formula}</div>
        <div className="num text-[12.5px] text-body">{figure.calculation}</div>
      </div>
      <div className={cx('num text-right text-[15px] whitespace-nowrap', strong ? 'font-bold text-navy' : 'font-semibold text-navy')}>
        <FigureValue figure={figure} format={format} />
      </div>
    </div>
  )
}

function OptionsTable({ risk }: { risk: Risk }) {
  return (
    <Card className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-[14px]">
        <thead>
          <tr className="border-b border-line text-left text-[11px] text-muted">
            <th className="px-5 py-3 font-semibold">Option</th>
            <th className="px-4 py-3 text-right font-semibold">Cost per year</th>
            <th className="px-4 py-3 text-right font-semibold">Expected loss avoided</th>
            <th className="px-4 py-3 text-right font-semibold">You still pay in a bad year</th>
            <th className="px-5 py-3 text-right font-semibold">Total annual cost of risk</th>
          </tr>
        </thead>
        <tbody>
          {risk.options.map((o) => (
            <OptionRow key={o.id} option={o} />
          ))}
        </tbody>
      </table>
    </Card>
  )
}

function OptionRow({ option: o }: { option: TreatmentOption }) {
  const muted = !o.available
  return (
    <tr className={cx('border-b border-line align-top last:border-0', o.recommended && 'bg-card', muted && 'text-muted')}>
      <td className="px-5 py-4">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <Badge tone={o.recommended ? 'navy' : 'outline'}>{o.recommended ? 'Recommended' : TYPE_LABEL[o.type]}</Badge>
          {o.recommended && <Badge tone="outline">{TYPE_LABEL[o.type]}</Badge>}
        </div>
        <div className={cx('font-semibold', muted ? 'text-muted' : 'text-navy')}>{o.label}</div>
        <div className="mt-0.5 max-w-xl text-[13px] text-body">{o.description}</div>
        {!o.available && o.unavailableReason && (
          <div className="mt-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-high">
            <CircleSlash className="h-3.5 w-3.5" /> {o.unavailableReason}
          </div>
        )}
        {o.line && o.available && (
          <Link to={`/price?line=${o.line}`} className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:text-navy">
            Compare insurers <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </td>
      <Num>
        <FigureValue figure={o.annualCost} />
      </Num>
      <Num>{o.ealReduction > 0 ? chf(o.ealReduction) : '–'}</Num>
      <Num>{chf(o.residualSevere)}</Num>
      <td className="px-5 py-4 text-right">
        <span className={cx('num text-[16px]', o.recommended ? 'font-bold text-navy' : 'font-semibold')}>
          <FigureValue figure={o.totalCostOfRisk} />
        </span>
      </td>
    </tr>
  )
}

function Num({ children }: { children: ReactNode }) {
  return <td className="num px-4 py-4 text-right whitespace-nowrap">{children}</td>
}
