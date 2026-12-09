import { ArrowRight, FileText, Sparkles, TrendingUp } from 'lucide-react'
import { useMemo } from 'react'
import { ExposureChart } from '../components/ExposureChart'
import { FigureValue } from '../components/FigureValue'
import { NoDataYet } from '../components/NoDataYet'
import { LockedRiskCard, RiskCard, RiskMatrix } from '../components/risk'
import { ButtonLink, Card, PageHeader, SectionLabel, StatTile } from '../components/ui'
import { aiTexts } from '../data'
import { assess } from '../logic/engine'
import { chf, formatDate } from '../logic/format'
import { useDemo } from '../state/DemoState'
import { useAssessment } from '../state/useAssessment'

export function Dashboard() {
  const { state } = useDemo()
  const a = useAssessment()

  // Figures before the simulated change, to show what changed.
  const before = useMemo(
    () => (state.changeSimulated ? assess({ ...state, changeSimulated: false }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.changeSimulated, state.selectedQuotes],
  )

  if (!a) return <NoDataYet step="02" label="Quantify" />

  const t = a.totals
  const delta = before ? t.uncoveredExposure.value - before.totals.uncoveredExposure.value : 0
  const justChanged = !!state.changeSimulatedAt && Date.now() - new Date(state.changeSimulatedAt).getTime() < 10_000
  const docCount = state.uploadedFiles.length || 3
  const counts = { high: t.highCount, medium: a.risks.filter((r) => r.severity === 'medium').length }

  return (
    <div className="animate-fade-in">
      <PageHeader
        number="02"
        label="Quantify"
        title={
          <>
            {chf(t.uncoveredExposure.value)} of your risk is not insured.
          </>
        }
        subtitle={
          a.mode === 'connected'
            ? `${t.riskCount} risks found in bexio, payroll, Microsoft 365 and your policies. Click any figure to see how we calculated it.`
            : `${t.riskCount} risks found in the ${docCount} documents you chose. Click any figure to see how we calculated it.`
        }
        actions={
          <ButtonLink to="/report" variant="secondary">
            <FileText className="h-4 w-4" /> Risk report
          </ButtonLink>
        }
      />

      {a.mode === 'getToKnow' && (
        <Card tone="navy" className="mb-6 flex flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <div className="text-[15px] font-bold">First risk check from your documents</div>
            <div className="text-[13px] text-sky">
              {a.locked.length} checks need connected systems, and some figures are estimates. Connect once to see everything, continuously.
            </div>
          </div>
          <ButtonLink to="/connect" variant="onNavy">
            Connect your systems <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </Card>
      )}

      {state.changeSimulated && before && (
        <Card tone="blue" className={`mb-6 flex flex-wrap items-center justify-between gap-4 px-6 py-3 ${justChanged ? 'animate-fade-in' : ''}`}>
          <div className="flex items-center gap-3 text-[14px] text-navy">
            <TrendingUp className="h-4 w-4 text-accent" aria-hidden />
            <span>
              <span className="font-semibold">Change detected {formatDate(state.changeSimulatedAt)}:</span> 3 new hires and inventory +40%.
              Uncovered exposure {delta >= 0 ? '+' : ''}
              {chf(delta)}.
            </span>
          </div>
          <ButtonLink to="/monitor" variant="ghost">
            See alerts <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </Card>
      )}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1.35fr_1fr_1fr_1fr]">
        <StatTile
          tone="navy"
          label="Uncovered exposure"
          value={<FigureValue figure={t.uncoveredExposure} />}
          valueClassName="text-[46px] tracking-[-0.02em]"
          caption={
            <>
              What you would pay yourself in a bad year (1 in 20)
              {delta > 0 && <span className="font-semibold text-white"> · +{chf(delta)} since the change</span>}
            </>
          }
          className={justChanged ? 'ring-2 ring-sky' : ''}
        />
        <StatTile label="Total risk exposure" value={<FigureValue figure={t.exposure} />} caption="Severe cases of all risks, before insurance" />
        <StatTile
          label="Expected loss / year"
          value={<FigureValue figure={t.eal} />}
          caption={
            <>
              Average cost of risk per year, <FigureValue figure={t.uncoveredEal} /> uninsured
            </>
          }
        />
        <StatTile
          label="Risks found"
          value={t.riskCount}
          caption={`${counts.high} high · ${counts.medium} medium${a.locked.length ? ` · ${a.locked.length} not checked` : ''}`}
        />
      </section>

      <section className="mt-10 grid gap-8 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-7">
          <SectionLabel className="mb-3">Top risks, ranked</SectionLabel>
          <div className="space-y-3">
            {a.risks.map((r, i) => (
              <RiskCard
                key={r.id}
                risk={r}
                rank={i + 1}
                flash={justChanged && (r.id === 'underinsurance' || r.id === 'payroll')}
              />
            ))}
            {a.locked.map((r) => (
              <LockedRiskCard key={r.id} risk={r} />
            ))}
          </div>
        </div>

        <div className="min-w-0 space-y-6 xl:col-span-5">
          <Card className="p-5">
            <SectionLabel className="mb-4">Risk matrix</SectionLabel>
            <RiskMatrix risks={a.risks} />
          </Card>

          <Card className="p-5">
            <SectionLabel className="mb-1">Who pays in a bad year</SectionLabel>
            <p className="mb-4 text-[13px] text-body">Severe case per risk, split by what existing policies pay.</p>
            <ExposureChart risks={a.risks} />
          </Card>

          <Card tone="blue" className="p-5">
            <div className="mb-2 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" aria-hidden />
              <SectionLabel>Policeye AI</SectionLabel>
            </div>
            <p className="text-[14px] leading-relaxed text-navy">{a.mode === 'getToKnow' ? aiTexts.dashboardInsightGetToKnow : aiTexts.dashboardInsight}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-sky/60 pt-4">
              <div>
                <div className="text-[11px] text-body">With recommended measures you pay</div>
                <div className="text-[22px] font-bold text-navy">{chf(t.afterMeasures.uncoveredExposure)}</div>
                <div className="text-[12px] text-body">instead of {chf(t.uncoveredExposure.value)} in a bad year</div>
              </div>
              <div>
                <div className="text-[11px] text-body">Cost of all measures</div>
                <div className="text-[22px] font-bold text-navy">{chf(t.afterMeasures.annualCost)}</div>
                <div className="text-[12px] text-body">per year, incl. premiums</div>
              </div>
            </div>
            <ButtonLink to="/treat" className="mt-4 w-full">
              Review recommendations <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          </Card>
        </div>
      </section>
    </div>
  )
}
