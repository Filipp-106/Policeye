import { BadgeCheck, Clock, FileText, Loader2, Printer, RefreshCw, Sparkles } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NoDataYet } from '../components/NoDataYet'
import { Button, Card, PageHeader, Wordmark, cx } from '../components/ui'
import { businessModel } from '../config/businessModel'
import { riskModel } from '../config/riskModel'
import { advisor, company } from '../data'
import { commissionRateLabel, earningsFor, proposal } from '../logic/earnings'
import { chf, formatDate, formatDateTime, pct } from '../logic/format'
import type { Assessment, TreatmentType } from '../logic/types'
import { ai } from '../services/ai'
import { useDemo } from '../state/DemoState'
import { useAssessment } from '../state/useAssessment'
import { quoteSignOffKey } from './Price'

const TYPE: Record<TreatmentType, string> = {
  accept: 'Accept',
  mitigate: 'Mitigate',
  control: 'Internal control',
  transfer: 'Transfer',
  combined: 'Mitigate + transfer',
}

export function Report() {
  const { state, generateReport } = useDemo()
  const a = useAssessment()
  const [generating, setGenerating] = useState(false)

  if (!a) return <NoDataYet step="06" label="Report" />

  const run = () => {
    setGenerating(true)
    window.setTimeout(() => {
      generateReport()
      setGenerating(false)
    }, 1400)
  }

  return (
    <div className="animate-fade-in">
      <div className="print:hidden">
        <PageHeader
          number="06"
          label="Report"
          title="One click. One risk report."
          subtitle="Summary, top risks in CHF, recommended measures, insurance proposal with disclosed commission, assumptions. Ready for your fiduciary, your bank or your board."
          actions={
            state.reportGeneratedAt && !generating ? (
              <>
                <Button variant="secondary" onClick={run}>
                  <RefreshCw className="h-4 w-4" /> Regenerate
                </Button>
                <Button onClick={() => window.print()}>
                  <Printer className="h-4 w-4" /> Export PDF
                </Button>
              </>
            ) : undefined
          }
        />
      </div>

      {generating ? (
        <Card className="flex items-center gap-3 p-8 text-[16px] text-navy">
          <Loader2 className="h-5 w-5 animate-spin text-accent" /> Policeye is writing your risk report…
        </Card>
      ) : !state.reportGeneratedAt ? (
        <Card tone="blue" className="flex flex-wrap items-center justify-between gap-4 p-8">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center bg-navy text-white">
              <FileText className="h-6 w-6" />
            </span>
            <div>
              <div className="text-[18px] font-bold text-navy">Risk report for {company.name}</div>
              <div className="text-[14px] text-body">
                {a.totals.riskCount} risks · {proposal(a).length} insurance proposals · based on {a.mode === 'connected' ? 'connected systems' : 'your documents'}
              </div>
            </div>
          </div>
          <Button size="lg" onClick={run}>
            <Sparkles className="h-4 w-4" /> Generate risk report
          </Button>
        </Card>
      ) : (
        <ReportDocument a={a} generatedAt={state.reportGeneratedAt} />
      )}
    </div>
  )
}

function ReportDocument({ a, generatedAt }: { a: Assessment; generatedAt: string }) {
  const { state } = useDemo()
  const t = a.totals
  const props = proposal(a)
  const e = earningsFor(state.currentPlan === 'none' ? 'monitor' : state.currentPlan, a.headcount, props)
  const docCount = state.uploadedFiles.length || 3
  const summary = ai.summarize(a, docCount)
  const measures = a.risks.map((r) => ({ risk: r, option: r.options.find((o) => o.id === r.recommendedOptionId)! }))
  const signed = measures.filter((m) => state.signOffs[m.risk.id]).length
  const g = riskModel.general

  return (
    <article className="report mx-auto max-w-[880px] border border-line bg-white px-12 py-10 text-[13px] text-body print:max-w-none print:border-0 print:p-0">
      <header className="flex items-start justify-between border-b-2 border-navy pb-5">
        <div>
          <Wordmark className="text-[26px]" />
          <div className="mt-1 text-[11px] text-muted">AI risk monitor for Swiss SMEs · See the gap before it costs.</div>
        </div>
        <div className="text-right text-[12px]">
          <div className="label-caps">Risk report</div>
          <div className="mt-1 text-[16px] font-bold text-navy">{company.name}</div>
          <div>
            {company.city} · {company.industryLabel} · NOGA {company.noga} · {a.headcount} employees
          </div>
          <div className="text-muted">Generated {formatDateTime(generatedAt)}</div>
        </div>
      </header>

      <ReportSection title="1. Summary">
        <p className="text-[14px] leading-relaxed text-navy">{summary}</p>
        <div className="mt-4 grid grid-cols-4 gap-3">
          <Kpi label="Uncovered exposure" value={chf(t.uncoveredExposure.value)} dark />
          <Kpi label="Total risk exposure" value={chf(t.exposure.value)} />
          <Kpi label="Expected loss / year" value={chf(t.eal.value)} />
          <Kpi label="Uncovered after measures" value={chf(t.afterMeasures.uncoveredExposure)} />
        </div>
        <p className="mt-3 text-[12px] text-muted">
          Recommendations signed off: {signed} of {measures.length}.{' '}
          {a.mode === 'getToKnow' && 'First check from documents only: some figures are estimates and 3 checks need connected systems.'}
        </p>
      </ReportSection>

      <ReportSection title="2. Top risks in CHF">
        <Table
          head={['#', 'Risk', 'Severity', 'Expected loss / year', 'Severe case (1 in 20)', 'Uncovered']}
          right={[3, 4, 5]}
          rows={a.risks.map((r, i) => [
            i + 1,
            <span key="n">
              <span className="font-semibold text-navy">{r.name}</span>
              <span className="block text-[11px] text-muted">{r.headline}</span>
            </span>,
            <span key="s" className={cx('font-semibold capitalize', `text-${r.severity}`)}>
              {r.severity}
            </span>,
            chf(r.eal.value),
            chf(r.severe.value),
            <b key="u" className="text-navy">
              {chf(r.uncoveredSevere.value)}
            </b>,
          ])}
          foot={['', 'Total', '', chf(t.eal.value), chf(t.exposure.value), chf(t.uncoveredExposure.value)]}
        />
      </ReportSection>

      <ReportSection title="3. Recommended measures">
        <Table
          head={['Risk', 'Recommended measure', 'Cost / year', 'You still pay (bad year)', 'Status']}
          right={[2, 3]}
          rows={measures.map(({ risk, option }) => {
            const s = state.signOffs[risk.id]
            return [
              <span key="r" className="font-semibold text-navy">
                {risk.name}
              </span>,
              <span key="m">
                {option.label}
                <span className="block text-[11px] text-muted">{TYPE[option.type]}</span>
              </span>,
              chf(option.annualCost.value),
              chf(option.residualSevere),
              s ? (
                <span key="s" className="inline-flex items-center gap-1 text-[12px] font-semibold text-low">
                  <BadgeCheck className="h-3.5 w-3.5" /> Signed off {formatDate(s.at)}
                </span>
              ) : (
                <span key="s" className="inline-flex items-center gap-1 text-[12px] text-muted">
                  <Clock className="h-3.5 w-3.5" /> Pending review
                </span>
              ),
            ]
          })}
          foot={['Total', '', chf(t.afterMeasures.annualCost), chf(t.afterMeasures.uncoveredExposure), '']}
        />
      </ReportSection>

      <ReportSection title="4. Insurance proposal">
        <Table
          head={['Cover', 'Insurer', 'Sum insured', 'Deductible', 'Premium / year', 'Fair band', 'Commission (disclosed)']}
          right={[2, 3, 4, 6]}
          rows={props.map((p) => {
            const line = a.lines[p.line]
            const q = p.quote
            const s = state.signOffs[quoteSignOffKey(p.line, q.id)]
            return [
              <span key="c" className="font-semibold text-navy">
                {p.label}
                <span className="block text-[11px] font-normal text-muted">{s ? `Signed off by ${s.advisorName}` : 'Pending advisor review'}</span>
              </span>,
              q.insurer,
              chf(q.sumInsured),
              q.waitingDays !== null ? `${q.waitingDays} d waiting` : chf(q.deductible ?? 0),
              <b key="p" className="text-navy">
                {chf(q.premium.value)}
              </b>,
              <span key="b" className={q.aboveBand ? 'font-semibold text-high' : ''}>
                {q.aboveBand ? 'Above' : q.belowBand ? 'Below' : 'Within'} ({chf(line.bandLow)}–{chf(line.bandHigh)})
              </span>,
              q.commission ? chf(q.commission.value) : '–',
            ]
          })}
          foot={['Total', '', '', '', chf(e.premiums), '', businessModel.commissionEnabled ? chf(e.commission.value) : '–']}
        />
        <p className="mt-2 text-[12px] text-muted">
          {businessModel.commissionEnabled
            ? `Commission: ${commissionRateLabel()} of the premium, paid by the insurer and included in the premium.`
            : 'No commission: Policeye is paid by subscription only.'}{' '}
          Insurers and quotes in this prototype are fictitious.
        </p>
      </ReportSection>

      <ReportSection title="5. What Policeye earns from this client (year 1)">
        <div className="grid grid-cols-3 gap-3">
          <Kpi label={`Subscription (${e.plan.name})`} value={chf(e.subscription.value)} />
          <Kpi label={`Commission (${commissionRateLabel()})`} value={chf(e.commission.value)} />
          <Kpi label="Total" value={chf(e.total.value)} dark />
        </div>
        {businessModel.commissionOffsetsSubscription && (
          <p className="mt-2 text-[12px] text-muted">Commission of {chf(e.credit)} is credited against the subscription.</p>
        )}
      </ReportSection>

      <ReportSection title="6. Assumptions">
        <ul className="grid list-disc grid-cols-2 gap-x-8 gap-y-1 pl-4 text-[12px]">
          <li>Expected annual loss = frequency × average loss per event.</li>
          <li>Severe case = loss in a bad year, about 1 in 20; the total adds up each risk’s severe case.</li>
          <li>Risk tolerance {chf(g.riskToleranceCHF)}; risk charge {pct(g.riskChargeRate)} of the severe case above it.</li>
          <li>Underinsurance: proportional rule (Art. 69 para. 2 VVG), waived up to {pct(riskModel.underinsurance.waiverThreshold)}.</li>
          <li>Cyber: {pct(riskModel.cyber.baseFrequency)} base frequency per year, {pct(riskModel.cyber.revenueAffectedShare)} of daily revenue lost during an outage.</li>
          <li>Business interruption: {riskModel.businessInterruption.downtimeDaysAverage} working days typical, {riskModel.businessInterruption.downtimeDaysSevere} days severe.</li>
          <li>Payroll: UVG {pct(riskModel.payroll.uvgPremiumRate, 1)}, KTG {pct(riskModel.payroll.ktgPremiumRate, 1)} of payroll; KTG pays {pct(riskModel.payroll.benefitRate)} of salary.</li>
          <li>Fair band: benchmark ± {pct(riskModel.premiumBenchmark.bandWidth)} by industry (NOGA {company.nogaDivision}), size and sum insured.</li>
          <li>
            Data: {a.mode === 'connected' ? 'bexio, payroll (Swissdec), Microsoft 365 and policies' : `${docCount} uploaded documents and benchmark estimates`}
            {state.changeSimulated ? ', including the latest detected change' : ''}.
          </li>
          <li>Explanations written by Policeye AI; all CHF figures come from fixed rules.</li>
        </ul>
      </ReportSection>

      <footer className="mt-8 border-t border-line pt-4 text-[11px] leading-relaxed text-muted">
        <b className="text-navy">Disclaimer.</b> This report was generated by the Policeye prototype with simulated data and simulated AI. It is not insurance or
        legal advice. Figures are estimates based on fixed rules; actual losses and premiums may differ. Recommendations become final only after sign-off by a licensed
        advisor ({advisor.name}, {advisor.title}). Production setup: data and AI hosted in Switzerland.
        <div className="mt-2">Prototype · simulated data and AI · {company.name} is a fictitious company.</div>
      </footer>
    </article>
  )
}

function ReportSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7 break-inside-avoid-page">
      <h2 className="mb-3 text-[15px] font-bold text-navy">{title}</h2>
      {children}
    </section>
  )
}

function Kpi({ label, value, dark }: { label: string; value: string; dark?: boolean }) {
  return (
    <div className={cx('p-3', dark ? 'bg-navy text-white' : 'bg-card text-navy')}>
      <div className={cx('text-[10px] font-semibold tracking-[0.12em] uppercase', dark ? 'text-sky' : 'text-accent')}>{label}</div>
      <div className="mt-1 text-[18px] font-bold">{value}</div>
    </div>
  )
}

function Table({ head, rows, foot, right = [] }: { head: ReactNode[]; rows: ReactNode[][]; foot?: ReactNode[]; right?: number[] }) {
  return (
    <table className="num w-full border-collapse text-[12px]">
      <thead>
        <tr className="border-b border-navy text-left text-[10.5px] text-muted">
          {head.map((h, i) => (
            <th key={i} className={cx('py-1.5 pr-2 font-semibold', right.includes(i) && 'text-right')}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, ri) => (
          <tr key={ri} className="border-b border-line align-top">
            {r.map((c, ci) => (
              <td key={ci} className={cx('py-1.5 pr-2', right.includes(ci) && 'text-right whitespace-nowrap')}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
      {foot && (
        <tfoot>
          <tr className="border-t border-navy font-bold text-navy">
            {foot.map((c, i) => (
              <td key={i} className={cx('py-1.5 pr-2', right.includes(i) && 'text-right whitespace-nowrap')}>
                {c}
              </td>
            ))}
          </tr>
        </tfoot>
      )}
    </table>
  )
}
