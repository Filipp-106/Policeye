import { BadgeCheck, Clock, FileText, Loader2, Palette, Printer, RefreshCw, Sparkles, TriangleAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { AdvisorReportHint } from '../components/HighExposure'
import { NoDataYet } from '../components/NoDataYet'
import { BrandingPanel, type CoverInfo } from '../components/report/BrandingPanel'
import { BrandLogo, DraftWatermark, ReportFooterLine, themeStyle, useReportFont, useReportLook, type ReportLook } from '../components/report/look'
import { ReportCover } from '../components/report/ReportCover'
import { ReviewOptions } from '../components/report/ReviewOptions'
import { ReviewSection } from '../components/report/ReviewSection'
import { SignatureModal, type SignerKind } from '../components/report/SignatureModal'
import { WorkflowBar } from '../components/report/WorkflowBar'
import { Button, Card, PageHeader, cx } from '../components/ui'
import { businessModel } from '../config/businessModel'
import { riskModel } from '../config/riskModel'
import { advisor, company } from '../data'
import { commissionRateLabel, earningsFor, proposal } from '../logic/earnings'
import { chf, formatDate, formatDateTime, pct } from '../logic/format'
import { fingerprintPayload, makeReportId, reportContentKey, sha256Hex } from '../logic/reportWorkflow'
import { placementFor } from '../logic/review'
import type { Assessment, TreatmentType } from '../logic/types'
import { ai } from '../services/ai'
import { useDemo } from '../state/DemoState'
import { useAssessment } from '../state/useAssessment'
import { useReview } from '../state/useReview'
import type { Signature } from '../types'
import { quoteSignOffKey } from './Price'

const TYPE: Record<TreatmentType, string> = {
  accept: 'Accept',
  mitigate: 'Mitigate',
  control: 'Internal control',
  transfer: 'Transfer',
  combined: 'Mitigate + transfer',
  update: 'Update',
}

/** Sign-off keys of every recommendation and insurance proposal in the report (the same keys the app uses). */
function recommendationKeys(a: Assessment): string[] {
  return [...a.risks.map((r) => r.id), ...proposal(a).map((p) => quoteSignOffKey(p.line, p.quote.id))]
}

export function Report() {
  const { state, generateReport, reviewReport, signReport, finalizeReport } = useDemo()
  const a = useAssessment()
  const look = useReportLook()
  const review = useReview()
  useReportFont(look.font)
  const [generating, setGenerating] = useState(false)
  const [brandingOpen, setBrandingOpen] = useState(false)
  const [signer, setSigner] = useState<SignerKind | null>(null)
  const [finalizing, setFinalizing] = useState(false)
  const [finalizeError, setFinalizeError] = useState<string | null>(null)

  if (!a) return <NoDataYet step="06" label="Report" />

  const docCount = state.uploadedFiles.length || 3
  const cover: CoverInfo | null = state.reportGeneratedAt
    ? {
        report: state.report,
        generatedAt: state.reportGeneratedAt,
        companyLine: `${company.industryLabel} · NOGA ${company.noga} · ${a.headcount} employees · ${company.city}`,
        basis: a.mode === 'connected' ? 'bexio, payroll (Swissdec), Microsoft 365 and policies' : `${docCount} uploaded documents and benchmark estimates`,
      }
    : null
  const keys = recommendationKeys(a)
  const recommendations = { total: keys.length, signed: keys.filter((k) => state.signOffs[k]).length }
  // Values read with low confidence must be confirmed before the company signs (and the report can be final)
  const signBlocked = review.unconfirmed.length > 0

  const onSign = (signature: Signature) => {
    if (signer === 'advisor') reviewReport(signature, reportContentKey(a, state), keys, advisor.title)
    else signReport(signature, reportContentKey(a, state))
    setSigner(null)
  }

  const finalize = async () => {
    setFinalizing(true)
    setFinalizeError(null)
    const now = new Date()
    const reportId = state.report.reportId ?? makeReportId(now)
    const finalizedAt = now.toISOString()
    let fingerprint: string | null = null
    try {
      fingerprint = await sha256Hex(fingerprintPayload(state.report, reportId, finalizedAt))
    } catch {
      setFinalizeError('The fingerprint needs a secure connection (https or localhost). The report was issued without one.')
    }
    // Internal quality assurance: a random share of self-assessments is reviewed by an advisor afterwards
    const qaSampled = state.report.type === 'self' ? Math.random() < businessModel.qaSampleRate : null
    finalizeReport(reportId, finalizedAt, fingerprint, qaSampled)
    setFinalizing(false)
  }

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
                {look.access.enabled && (
                  <Button variant="secondary" onClick={() => setBrandingOpen(true)}>
                    <Palette className="h-4 w-4" /> Report branding
                  </Button>
                )}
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
        cover && (
          <>
            <ReviewOptions />
            <WorkflowBar
              look={look}
              signBlocked={signBlocked}
              onAdvisor={() => setSigner('advisor')}
              onManagement={() => setSigner('management')}
              onFinalize={finalize}
              finalizing={finalizing}
              finalizeError={finalizeError}
            />
            <ReportDocument
              a={a}
              look={look}
              cover={cover}
              review={
                <ReviewSection
                  look={look}
                  report={state.report}
                  generatedAt={cover.generatedAt}
                  basis={cover.basis}
                  companyName={look.branding.companyName}
                  recommendations={recommendations}
                  onAdvisor={() => setSigner('advisor')}
                  onManagement={() => setSigner('management')}
                  onFinalize={finalize}
                  finalizing={finalizing}
                  signBlocked={signBlocked}
                />
              }
            />
            {/* After the report (warning and measures are in it): calm hint, never printed */}
            {review.highExposures.length > 0 && <AdvisorReportHint className="mx-auto mt-4 max-w-[880px]" />}
          </>
        )
      )}

      {brandingOpen && cover && <BrandingPanel look={look} cover={cover} onClose={() => setBrandingOpen(false)} />}
      {signer && <SignatureModal kind={signer} onCancel={() => setSigner(null)} onSign={onSign} />}
    </div>
  )
}

function ReportDocument({ a, look, cover, review }: { a: Assessment; look: ReportLook; cover: CoverInfo; review: ReactNode }) {
  const { state } = useDemo()
  const { required, highExposureFor } = useReview()
  const { branding, theme, font } = look
  const report = state.report
  const generatedAt = cover.generatedAt
  const t = a.totals
  const props = proposal(a)
  const e = earningsFor(state.currentPlan === 'none' ? 'monitor' : state.currentPlan, a.headcount, props)
  const docCount = state.uploadedFiles.length || 3
  const summary = ai.summarize(a, docCount)
  const watermark = report.status !== 'final'
  const measures = a.risks.map((r) => ({ risk: r, option: r.options.find((o) => o.id === r.recommendedOptionId)! }))
  const signed = measures.filter((m) => state.signOffs[m.risk.id]).length
  const placedLines = props.filter((p) => placementFor(state, p.line, p.quote.id))
  const g = riskModel.general

  return (
    // On narrow screens the document scrolls sideways inside this frame instead of widening the page
    <div className="overflow-x-auto print:overflow-visible">
    <article
      className="report relative mx-auto max-w-[880px] min-w-[600px] border border-line bg-white px-6 py-8 text-[13px] text-body sm:px-12 sm:py-10 print:max-w-none print:min-w-0 print:border-0 print:p-0"
      style={themeStyle(theme, font)}
    >
      {watermark && <DraftWatermark type={report.type} />}
      <ReportCover look={look} {...cover} />
      <div className="-mx-6 my-10 border-t border-dashed border-line sm:-mx-12 print:hidden" aria-hidden />

      <table className="report-frame w-full">
        <thead className="hidden print:table-header-group">
          <tr>
            <td className="p-0">
              <div className="mb-2 flex items-center justify-between gap-4 border-b-[1.5px] border-(--r-primary) pb-2">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="shrink-0">
                    <BrandLogo branding={branding} size="header" />
                  </span>
                  <span className="min-w-0 truncate text-[12px] font-bold text-(--r-ink)">{branding.companyName}</span>
                </div>
                <div className="text-[10px] whitespace-nowrap text-muted">Risk report · generated {formatDateTime(generatedAt)}</div>
              </div>
            </td>
          </tr>
        </thead>
        <tfoot className="hidden print:table-footer-group">
          <tr>
            <td className="p-0">
              <ReportFooterLine branding={branding} report={report} className="mt-6" />
            </td>
          </tr>
        </tfoot>
        <tbody>
          <tr>
            <td className="p-0 align-top">
      <ReportSection title="1. Summary">
        <p className="text-[14px] leading-relaxed text-(--r-ink)">{summary}</p>
        <div className="mt-4 grid grid-cols-4 gap-3">
          <Kpi label="Uncovered exposure" value={chf(t.uncoveredExposure.value)} dark />
          <Kpi label="Total risk exposure" value={chf(t.exposure.value)} />
          <Kpi label="Expected loss / year" value={chf(t.eal.value)} />
          <Kpi label="Uncovered after measures" value={chf(t.afterMeasures.uncoveredExposure)} />
        </div>
        <p className="mt-3 text-[12px] text-muted">
          {report.type === 'advisor'
            ? `Recommendations signed off: ${signed} of ${measures.length}.`
            : signed
              ? `Generated by Policeye AI. ${signed} of ${measures.length} recommendations signed off by an advisor.`
              : 'Generated by Policeye AI. Not reviewed by a Policeye advisor.'}{' '}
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
              <span className="font-semibold text-(--r-ink)">{r.name}</span>
              <span className="block text-[11px] text-muted">{r.headline}</span>
              {highExposureFor(r.id) && (
                <span className="mt-0.5 flex items-start gap-1 text-[11px] font-semibold text-medium">
                  <TriangleAlert className="mt-px h-3 w-3 shrink-0" aria-hidden /> {highExposureFor(r.id)!.message}
                </span>
              )}
            </span>,
            <span key="s" className={cx('font-semibold capitalize', `text-${r.severity}`)}>
              {r.severity}
            </span>,
            chf(r.eal.value),
            chf(r.severe.value),
            <b key="u" className="text-(--r-ink)">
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
              <span key="r" className="font-semibold text-(--r-ink)">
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
              ) : required(risk.id) ? (
                <span key="s" className="inline-flex items-center gap-1 text-[12px] text-muted">
                  <Clock className="h-3.5 w-3.5" /> Pending review
                </span>
              ) : (
                <span key="s" className="inline-flex items-center gap-1 text-[12px] text-muted">
                  <Sparkles className="h-3.5 w-3.5" /> Generated by Policeye AI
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
            const key = quoteSignOffKey(p.line, q.id)
            const s = state.signOffs[key]
            const placement = placementFor(state, p.line, q.id)
            const status = placement
              ? placement.approvedBy
                ? `Placement through Policeye · approved by ${placement.approvedBy}`
                : 'Placement pending advisor review'
              : s
                ? `Signed off by ${s.advisorName}`
                : required(key)
                  ? 'Pending advisor review'
                  : 'Generated by Policeye AI'
            return [
              <span key="c" className="font-semibold text-(--r-ink)">
                {p.label}
                <span className="block text-[11px] font-normal text-muted">{status}</span>
              </span>,
              q.insurer,
              chf(q.sumInsured),
              q.waitingDays !== null ? `${q.waitingDays} d waiting` : chf(q.deductible ?? 0),
              <b key="p" className="text-(--r-ink)">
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
        {placedLines.length > 0 && (
          <p className="mt-1 text-[12px] font-semibold text-(--r-ink)">
            Placement through Policeye ({placedLines.map((p) => p.label).join(', ')}):{' '}
            {businessModel.advisorReviewIncludedForPlacements
              ? 'Advisor review included, financed by the commission disclosed above.'
              : 'reviewed by a licensed advisor.'}
          </p>
        )}
      </ReportSection>

      {/* Commission disclosure only: no subscription, no total */}
      <ReportSection title="5. Insurance commission">
        {businessModel.commissionEnabled ? (
          <p className="text-[12px] leading-relaxed text-body">
            Insurers pay Policeye a commission of {commissionRateLabel()} of the premium:{' '}
            <b className="text-(--r-ink)">{chf(e.commission.value)} a year</b> on the proposed policies ({chf(e.premiums)} premiums a year). It is included in
            the premium, never added on top.
          </p>
        ) : (
          <p className="text-[12px] leading-relaxed text-body">No commission: the quotes are shown net of commission.</p>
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

      {review}

      <footer className="report-keep mt-8 border-t border-line pt-4 text-[11px] leading-relaxed text-muted">
        <b className="text-(--r-ink)">Disclaimer.</b> This report was generated by the Policeye prototype with simulated data and simulated AI. It is not insurance or
        legal advice. Figures are estimates based on fixed rules; actual losses and premiums may differ. Recommendations become final only after sign-off by a licensed
        advisor ({advisor.name}, {advisor.title}). Production setup: data and AI hosted in Switzerland.
        <div className="mt-2">Prototype · simulated data and AI · {company.name} is a fictitious company.</div>
      </footer>
            </td>
          </tr>
        </tbody>
      </table>

      <ReportFooterLine branding={branding} report={report} className="mt-8 print:hidden" />
    </article>
    </div>
  )
}

function ReportSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7 break-inside-avoid-page">
      <h2 className="mb-3 text-[15px] font-bold text-(--r-ink)">{title}</h2>
      {children}
    </section>
  )
}

function Kpi({ label, value, dark }: { label: string; value: string; dark?: boolean }) {
  return (
    <div className={cx('p-3', dark ? 'bg-(--r-primary) text-(--r-on-primary)' : 'bg-(--r-tint) text-(--r-ink)')}>
      <div className={cx('text-[10px] font-semibold tracking-[0.12em] uppercase', dark ? 'opacity-80' : 'text-(--r-accent-ink)')}>{label}</div>
      <div className="mt-1 text-[18px] font-bold">{value}</div>
    </div>
  )
}

function Table({ head, rows, foot, right = [] }: { head: ReactNode[]; rows: ReactNode[][]; foot?: ReactNode[]; right?: number[] }) {
  return (
    <table className="report-table num w-full border-collapse text-[12px]">
      <thead>
        <tr className="border-b border-(--r-primary) text-left text-[10.5px] text-muted">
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
          <tr className="border-t border-(--r-primary) font-bold text-(--r-ink)">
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
