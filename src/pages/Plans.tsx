import { ArrowRight, Check, Eye, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { FigureValue } from '../components/FigureValue'
import { Badge, Button, Card, PageHeader, SectionLabel, cx } from '../components/ui'
import { businessModel, type Plan } from '../config/businessModel'
import { company } from '../data'
import { commissionRateLabel, earningsFor, monthlyPrice, planFeatureList, planIncludes, proposal } from '../logic/earnings'
import { chf } from '../logic/format'
import { useDemo } from '../state/DemoState'
import { useAssessment } from '../state/useAssessment'

export function Plans() {
  const { state, setPlan } = useDemo()
  const a = useAssessment()
  const navigate = useNavigate()
  const bm = businessModel
  const headcount = a?.headcount ?? company.employees
  const current = state.currentPlan
  const props = a ? proposal(a) : []
  const earningsPlan = current === 'none' ? 'monitor' : current
  const e = earningsFor(earningsPlan, headcount, props)

  const modelLine =
    bm.subscriptionEnabled && bm.commissionEnabled
      ? `Monitoring subscription plus a disclosed ${commissionRateLabel()} commission paid by insurers${bm.commissionOffsetsSubscription ? ', credited against your subscription' : ''}.`
      : bm.subscriptionEnabled
        ? 'Subscription only. No commission: we earn nothing on the insurance you buy.'
        : `Free for you. Insurers pay a disclosed ${commissionRateLabel()} commission on the premiums.`

  const choose = (p: Plan) => {
    setPlan(p.id)
    if (p.includesMonitoring && state.mode !== 'connected') navigate('/connect')
  }

  return (
    <div className="animate-fade-in">
      <PageHeader label="Plans & pricing" title="Professional risk management at SME prices." subtitle={modelLine} />

      <div className="grid gap-4 lg:grid-cols-3">
        {bm.plans.map((p: Plan) => {
          const isCurrent = p.id === current
          const price = monthlyPrice(p, headcount)
          return (
            <Card key={p.id} className={cx('flex flex-col p-6', isCurrent && 'border-accent ring-1 ring-accent')}>
              <div className="flex items-start justify-between gap-2">
                <div className="text-[20px] font-bold text-navy">{p.name}</div>
                {isCurrent && <Badge tone="navy">Your plan</Badge>}
              </div>
              <div className="mt-1 text-[13px] text-body">{p.tagline}</div>
              <div className="mt-5 flex items-baseline gap-1.5">
                {price > 0 ? (
                  <>
                    <span className="text-[40px] leading-none font-bold text-navy">{chf(price)}</span>
                    <span className="text-[14px] text-muted">/ month</span>
                  </>
                ) : (
                  <span className="text-[40px] leading-none font-bold text-navy">Free</span>
                )}
              </div>
              <div className="mt-1.5 min-h-[20px] text-[12px] text-muted">
                {p.oneOff
                  ? p.freeRiskChecks
                    ? `${p.freeRiskChecks} free risk checks · any number of documents per check`
                    : 'One-off check'
                  : !bm.subscriptionEnabled
                    ? 'Funded by the disclosed commission'
                    : [
                        bm.freeTrialMonths > 0 && `First ${bm.freeTrialMonths} ${bm.freeTrialMonths === 1 ? 'month' : 'months'} free`,
                        bm.sizePricing.enabled &&
                          bm.sizePricing.bands.map((b) => `${b.label}: ${chf(Math.round(p.monthlyPriceCHF * b.multiplier))}`).join(' · '),
                        'billed monthly',
                        planIncludes(p.id, 'advisorReviewedReport') &&
                          bm.advisorPlanMinimumTermMonths > 0 &&
                          `minimum term ${bm.advisorPlanMinimumTermMonths} months`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
              </div>
              <div className="mt-4 text-[12px] font-semibold text-accent">Best for: {p.targetCompanySize}</div>
              <ul className="mt-4 flex-1 space-y-2 border-t border-line pt-4 text-[14px] text-navy">
                {planFeatureList(p).map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {f}
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                {isCurrent ? (
                  <Button variant="secondary" className="w-full" disabled>
                    <Check className="h-4 w-4" /> Current plan
                  </Button>
                ) : (
                  <Button variant={p.includesMonitoring ? 'primary' : 'secondary'} className="w-full" onClick={() => choose(p)}>
                    {p.includesMonitoring && state.mode !== 'connected' ? `Upgrade: connect your systems` : `Switch to ${p.name}`}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </Card>
          )
        })}
      </div>

      {bm.advisorReviewIncludedForPlacements && (
        <p className="mt-4 flex items-start gap-2 text-[13px] text-body">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          In every plan: insurance placed through Policeye is always reviewed by a licensed advisor. This review is included, financed by the disclosed
          commission.
        </p>
      )}

      <section className="mt-10 grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card className="p-6">
          <SectionLabel className="mb-4">Upgrade path</SectionLabel>
          <ol className="grid gap-3 md:grid-cols-3">
            {[
              { id: 'getToKnow', step: 'Start', title: 'Get to know', text: 'Upload the documents you choose. First risk check in CHF.' },
              { id: 'monitor', step: 'Trust', title: 'Monitor', text: 'Connect bexio, payroll, Microsoft 365 and policies. Early warning.' },
              { id: 'monitorAdvisor', step: 'Grow', title: 'Monitor + Advisor', text: 'A licensed advisor on call as the company grows.' },
            ].map((s, i) => {
              const here = s.id === current
              return (
                <li key={s.id} className={cx('relative p-4', here ? 'bg-navy text-white' : 'bg-card text-navy')}>
                  <div className={cx('label-caps mb-1 text-[10px]', here ? 'text-sky' : '')}>
                    {String(i + 1).padStart(2, '0')} · {s.step}
                  </div>
                  <div className="text-[16px] font-bold">{s.title}</div>
                  <div className={cx('mt-1 text-[13px]', here ? 'text-sky' : 'text-body')}>{s.text}</div>
                  {here && <div className="mt-2 text-[12px] font-semibold text-white">You are here</div>}
                </li>
              )
            })}
          </ol>
          <p className="mt-4 text-[13px] text-body">
            Privacy concerns first, full benefit later: clients start with documents only and connect their systems once they trust the results.
          </p>
        </Card>

        {/* Transparency, kept visible but quiet: secondary to the plans and the upgrade path */}
        <Card tone="canvas" className="self-start p-5">
          <div className="mb-2 flex items-center gap-2 text-[12px] font-semibold text-body">
            <Eye className="h-3.5 w-3.5 text-muted" /> What Policeye earns from you
          </div>
          <div className="text-[12px] text-muted">
            Year 1, plan “{e.plan.name}”, with the insurance proposal for {company.name}.
          </div>
          <table className="num mt-3 w-full text-[13px] text-body">
            <tbody>
              <tr className="border-b border-line">
                <td className="py-1.5">Subscription</td>
                <td className="py-1.5 text-right">
                  <FigureValue figure={e.subscription} />
                </td>
              </tr>
              <tr className="border-b border-line">
                <td className="py-1.5">
                  Commission ({commissionRateLabel()} of {chf(e.premiums)} premiums)
                  <div className="text-[11px] text-muted">Paid by the insurers, included in the premium</div>
                </td>
                <td className="py-1.5 text-right align-top">
                  <FigureValue figure={e.commission} />
                </td>
              </tr>
              {bm.commissionOffsetsSubscription && (
                <tr className="border-b border-line">
                  <td className="py-1.5">Commission credited against your subscription</td>
                  <td className="py-1.5 text-right">– {chf(e.credit)}</td>
                </tr>
              )}
              <tr>
                <td className="pt-2 font-semibold text-navy">Policeye earns per year</td>
                <td className="pt-2 text-right font-semibold text-navy">
                  <FigureValue figure={e.total} />
                </td>
              </tr>
            </tbody>
          </table>
          <p className="mt-3 text-[11px] text-muted">
            Full transparency: every quote shows our commission. You pay the subscription{bm.commissionOffsetsSubscription ? ' minus the commission credit' : ''}; the
            commission is never added on top of the premium.
          </p>
        </Card>
      </section>

      <p className="mt-6 text-[12px] text-muted">Prototype: plans, prices and commission are placeholders and can be changed in one place.</p>
    </div>
  )
}
