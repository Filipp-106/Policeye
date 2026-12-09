import { ArrowRight, Check, CircleAlert, Eye, TriangleAlert, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { FigureValue } from '../components/FigureValue'
import { NoDataYet } from '../components/NoDataYet'
import { SignOffPanel } from '../components/SignOffPanel'
import { Badge, Button, Card, PageHeader, SectionLabel, cx } from '../components/ui'
import { businessModel } from '../config/businessModel'
import { riskModel } from '../config/riskModel'
import { company, getPolicy } from '../data'
import { selectedQuote } from '../logic/benchmark'
import { commissionRateLabel, earningsFor, proposal } from '../logic/earnings'
import { chf, formatDate, pct } from '../logic/format'
import type { Assessment, LineEvaluation, QuoteEvaluation } from '../logic/types'
import { useDemo } from '../state/DemoState'
import { useAssessment } from '../state/useAssessment'
import type { LineId } from '../types'

export const quoteSignOffKey = (line: LineId, quoteId: string) => `quote:${line}:${quoteId}`

export function Price() {
  const a = useAssessment()
  const [params, setParams] = useSearchParams()
  const { state } = useDemo()
  if (!a) return <NoDataYet step="04" label="Price" />

  const order: LineId[] = ['property', 'cyber', 'bi']
  const props = proposal(a).sort((x, y) => order.indexOf(x.line) - order.indexOf(y.line))
  const lineIds = order.filter((l) => props.some((p) => p.line === l))
  const fallback = lineIds[0] ?? 'cyber'
  const requested = params.get('line') as LineId | null
  const current: LineId = requested && a.lines[requested] ? requested : fallback
  const line = a.lines[current]
  const earnings = earningsFor(state.currentPlan === 'none' ? 'monitor' : state.currentPlan, a.headcount, props)

  return (
    <div className="animate-fade-in">
      <PageHeader
        number="04"
        label="Price"
        title="Fair prices. Every commission disclosed."
        subtitle="For every risk we recommend to transfer, we ask three insurers for the same cover and check each quote against a fair-price benchmark for firms like yours."
      />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4" role="tablist" aria-label="Insurance lines">
        {props.map((p) => {
          const active = p.line === current
          const signed = !!state.signOffs[quoteSignOffKey(p.line, p.quote.id)]
          return (
            <button
              key={p.line}
              role="tab"
              aria-selected={active}
              onClick={() => setParams({ line: p.line }, { replace: true })}
              className={cx(
                'flex flex-col items-start rounded-[2px] border p-4 text-left transition-colors',
                active ? 'border-accent bg-white ring-1 ring-accent' : 'border-line bg-white hover:border-accent',
              )}
            >
              <span className="label-caps mb-2 text-[10px]">{p.riskName}</span>
              <span className="text-[16px] font-bold text-navy">{p.label}</span>
              <span className="mt-1 text-[13px] text-body">
                {p.quote.insurer} · <span className="num font-semibold text-navy">{chf(p.quote.premium.value)}</span> / year
              </span>
              <span className={cx('mt-2 text-[12px]', signed ? 'font-semibold text-low' : 'text-muted')}>
                {signed ? '✓ Signed off by advisor' : 'Pending advisor review'}
              </span>
            </button>
          )
        })}
        <Card tone="navy" className="p-4">
          <div className="label-caps mb-2 text-[10px] text-sky">Your insurance proposal</div>
          <div className="text-[24px] leading-tight font-bold">{chf(earnings.premiums)}</div>
          <div className="text-[13px] text-sky">premiums per year, {props.length} policies</div>
          {businessModel.commissionEnabled ? (
            <div className="mt-2 text-[12px] text-white">
              Policeye earns <FigureValue figure={earnings.commission} className="font-semibold" /> ({commissionRateLabel()}, disclosed)
            </div>
          ) : (
            <div className="mt-2 text-[12px] text-white">No commission: Policeye is paid by subscription only</div>
          )}
        </Card>
      </div>

      <LineSection key={line.id} line={line} assessment={a} />
    </div>
  )
}

function LineSection({ line, assessment }: { line: LineEvaluation; assessment: Assessment }) {
  const risk = assessment.risks.find((r) => r.id === line.riskId)
  const chosen = selectedQuote(line)
  const property = getPolicy('property')

  return (
    <section className="mt-8">
      <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <Card className="p-5">
          <SectionLabel className="mb-3">What we asked for</SectionLabel>
          <div className="text-[18px] font-bold text-navy">{line.label}</div>
          <p className="mt-1 text-[14px] text-body">{line.coverDescription}</p>
          <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-line pt-4 text-[13px]">
            <div>
              <dt className="text-muted">Sum insured</dt>
              <dd className="num text-[18px] font-bold text-navy">
                <FigureValue figure={line.sumInsured} />
              </dd>
            </div>
            <div>
              <dt className="text-muted">For the risk</dt>
              <dd>
                {risk ? (
                  <Link to={`/risks/${risk.id}`} className="font-semibold text-accent hover:text-navy">
                    {risk.name} →
                  </Link>
                ) : (
                  '–'
                )}
              </dd>
            </div>
          </dl>
          {line.id === 'property' && (
            <p className="mt-4 bg-canvas p-3 text-[13px] text-body">
              Today: {property.insurer}, {chf(property.premium)} per year, stock insured for only {chf(property.sumsInsured?.[1]?.amount ?? 0)}.
              Renewal on {formatDate(property.renewalDate)}: the moment to switch or adjust.
            </p>
          )}
          {line.id === 'cyber' && (
            <p className="mt-4 bg-canvas p-3 text-[13px] text-body">
              All three insurers require multi-factor authentication first. That is why we recommend fixing the security basics together with the cover.
            </p>
          )}
          {line.id === 'bi' && (
            <p className="mt-4 bg-canvas p-3 text-[13px] text-body">
              Your production depends on one CNC machine. Check that machinery breakdown is included: one quote excludes it.
            </p>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-1 flex flex-wrap items-baseline justify-between gap-3">
            <SectionLabel>Fair-price benchmark</SectionLabel>
            <span className="text-[13px] text-body">
              Benchmark <FigureValue figure={line.benchmark} className="num font-bold text-navy" />
            </span>
          </div>
          <p className="mb-5 text-[13px] text-body">
            Fair band {chf(line.bandLow)}–{chf(line.bandHigh)} for firms like yours: {company.industryLabel.toLowerCase()} (NOGA {company.nogaDivision}),
            similar size, sum insured {chf(line.sumInsured.value)}.
          </p>
          <BenchmarkBand line={line} />
        </Card>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {line.quotes.map((q) => (
          <QuoteCard key={q.id} quote={q} line={line} />
        ))}
      </div>

      <p className="mt-3 text-[12px] text-muted">
        Recommended: the cheapest quote that is not above the fair band and scores at least {riskModel.premiumBenchmark.minCoverageScore} for coverage.
        Prototype: insurers and quotes are fictitious.
      </p>

      <div className="mt-6">
        <SignOffPanel
          signOffKey={quoteSignOffKey(line.id, chosen.id)}
          subject={`Insurance proposal: ${line.label}, ${chosen.insurer}, ${chf(chosen.premium.value)} per year`}
        />
      </div>
    </section>
  )
}

function BenchmarkBand({ line }: { line: LineEvaluation }) {
  const values = [line.bandLow, line.bandHigh, ...line.quotes.map((q) => q.premium.value)]
  const min = Math.min(...values) * 0.88
  const max = Math.max(...values) * 1.06
  const x = (v: number) => `${((v - min) / (max - min)) * 100}%`

  return (
    <div>
      <div className="relative h-[118px]">
        {/* fair band */}
        <div
          className="absolute top-[44px] h-[34px] bg-card"
          style={{ left: x(line.bandLow), width: `calc(${x(line.bandHigh)} - ${x(line.bandLow)})` }}
          aria-hidden
        />
        <div className="absolute top-[82px] text-[11px] text-muted" style={{ left: x(line.bandLow) }}>
          {chf(line.bandLow)}
        </div>
        <div className="absolute top-[82px] -translate-x-full text-[11px] text-muted" style={{ left: x(line.bandHigh) }}>
          {chf(line.bandHigh)}
        </div>
        {/* benchmark */}
        <div className="absolute top-[40px] h-[42px] w-[2px] bg-navy" style={{ left: x(line.benchmark.value) }} aria-hidden />
        <div className="absolute top-[98px] -translate-x-1/2 text-[11px] font-semibold whitespace-nowrap text-navy" style={{ left: x(line.benchmark.value) }}>
          Benchmark
        </div>
        {/* axis */}
        <div className="absolute top-[78px] right-0 left-0 h-px bg-line" aria-hidden />
        {/* quotes */}
        {line.quotes.map((q) => (
          <div key={q.id} className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: x(q.premium.value) }}>
            <span className="num mb-1 text-[11px] font-semibold whitespace-nowrap text-navy">{chf(q.premium.value)}</span>
            <span
              title={`${q.insurer}: ${chf(q.premium.value)}${q.aboveBand ? ' – above the fair band' : ''}`}
              className={cx(
                'flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold text-white ring-2 ring-white',
                q.aboveBand ? 'bg-high' : 'bg-chart-uncovered',
              )}
            >
              {q.insurer.slice(-1)}
            </span>
            <span className="h-[28px] w-px bg-navy/30" aria-hidden />
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-4 bg-card" /> Fair band (± {pct(riskModel.premiumBenchmark.bandWidth)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-chart-uncovered" /> Quote within or below band
        </span>
        <span className="inline-flex items-center gap-1.5">
          <TriangleAlert className="h-3 w-3 text-high" /> Quote above band
        </span>
      </div>
    </div>
  )
}

function QuoteCard({ quote: q, line }: { quote: QuoteEvaluation; line: LineEvaluation }) {
  const { selectQuote } = useDemo()
  const selected = line.selectedQuoteId === q.id
  const overBy = q.premium.value / line.benchmark.value - 1

  return (
    <Card className={cx('flex flex-col p-5', selected && 'border-accent ring-1 ring-accent')}>
      <div className="flex items-start justify-between gap-2">
        <div className="text-[18px] font-bold text-navy">{q.insurer}</div>
        <div className="flex flex-wrap justify-end gap-1.5">
          {q.recommended && <Badge tone="navy">Recommended</Badge>}
          {selected && !q.recommended && <Badge tone="accent">Your choice</Badge>}
        </div>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="text-[32px] leading-none font-bold text-navy">
          <FigureValue figure={q.premium} />
        </span>
        <span className="text-[13px] text-muted">/ year</span>
      </div>
      <div className="mt-2 text-[12px] font-semibold">
        {q.aboveBand ? (
          <span className="inline-flex items-center gap-1 text-high">
            <TriangleAlert className="h-3.5 w-3.5" /> {pct(overBy, 0)} above benchmark: above the fair band
          </span>
        ) : q.belowBand ? (
          <span className="inline-flex items-center gap-1 text-medium">
            <CircleAlert className="h-3.5 w-3.5" /> Below the fair band: check what is excluded
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-low">
            <Check className="h-3.5 w-3.5" /> Within the fair band
          </span>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-[13px]">
        <div>
          <dt className="text-muted">Sum insured</dt>
          <dd className="num font-semibold text-navy">{chf(q.sumInsured)}</dd>
        </div>
        <div>
          <dt className="text-muted">{q.waitingDays !== null ? 'Waiting period' : 'Deductible'}</dt>
          <dd className="num font-semibold text-navy">
            {q.waitingDays !== null ? `${q.waitingDays} ${q.waitingDays === 1 ? 'day' : 'days'}` : chf(q.deductible ?? 0)}
          </dd>
        </div>
      </dl>

      <div className="mt-4">
        <div className="flex items-baseline justify-between text-[13px]">
          <span className="text-muted">Coverage score</span>
          <span className="num font-bold text-navy">
            <FigureValue figure={q.coverageScore} format="number" /> / 100
          </span>
        </div>
        <div className="mt-1.5 h-2 w-full rounded-full bg-card">
          <div className="h-2 rounded-full bg-chart-uncovered" style={{ width: `${q.coverageScore.value}%` }} />
        </div>
      </div>

      <ul className="mt-4 space-y-1.5 text-[13px]">
        {q.criteria.map((c) => (
          <li key={c.id} className={cx('flex items-start gap-2', c.met ? 'text-navy' : 'text-muted')}>
            {c.met ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-low" /> : <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-high" />}
            <span className={cx(!c.met && 'line-through decoration-muted/50')}>{c.label}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 text-[12px] text-body">
        <span className="font-semibold text-navy">Key exclusions: </span>
        {q.exclusions.join(' · ')}
      </div>
      {q.precondition && (
        <div className="mt-1 text-[12px] text-body">
          <span className="font-semibold text-navy">Precondition: </span>
          {q.precondition}
        </div>
      )}

      <div className="mt-4 flex items-start gap-2 bg-canvas p-3 text-[12px] text-body">
        <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden />
        {q.commission ? (
          <span>
            <span className="font-semibold text-navy">Full transparency:</span> Policeye earns{' '}
            <FigureValue figure={q.commission} className="font-semibold text-navy" /> a year on this quote ({commissionRateLabel()} of the premium, paid by{' '}
            {q.insurer}).
          </span>
        ) : (
          <span>
            <span className="font-semibold text-navy">Full transparency:</span> no commission. Policeye is paid by your subscription only.
          </span>
        )}
      </div>

      <div className="mt-auto pt-5">
        {selected ? (
          <Button variant="secondary" className="w-full" disabled>
            <Check className="h-4 w-4" /> Selected for your proposal
          </Button>
        ) : (
          <Button variant="secondary" className="w-full" onClick={() => selectQuote(line.id, q.id)}>
            Choose {q.insurer} <ArrowRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </Card>
  )
}
