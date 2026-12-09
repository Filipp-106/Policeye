import { ArrowRight, Bell, CircleAlert, CircleCheck, Lock, TriangleAlert, Zap } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { SourceIcon } from '../components/FigureValue'
import { NoDataYet } from '../components/NoDataYet'
import { Badge, Button, ButtonLink, Card, PageHeader, SectionLabel, cx } from '../components/ui'
import { simulatedChange } from '../data'
import { buildAlerts, type AlertItem } from '../logic/alerts'
import { assess } from '../logic/engine'
import { chf, formatDate, formatDateTime } from '../logic/format'
import { RISK_META } from '../logic/risks'
import type { Indicator, SourceKind } from '../logic/types'
import { useDemo } from '../state/DemoState'
import { useAssessment } from '../state/useAssessment'

export function Monitor() {
  const { state, simulateChange, markAlertsSeen } = useDemo()
  const a = useAssessment()
  const before = useMemo(
    () => (state.changeSimulated ? assess({ ...state, changeSimulated: false }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.changeSimulated, state.selectedQuotes],
  )
  const alerts = useMemo(() => buildAlerts(state, a, before), [state, a, before])
  const unseen = alerts.filter((x) => !state.seenAlertIds.includes(x.id)).map((x) => x.id)

  // Mark alerts as seen a moment after they are shown, so "NEW" stays visible during the demo.
  useEffect(() => {
    if (!unseen.length) return
    const t = window.setTimeout(() => markAlertsSeen(unseen), 15_000)
    return () => window.clearTimeout(t)
  }, [unseen.join(','), markAlertsSeen]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!a) return <NoDataYet step="05" label="Monitor" />

  if (a.mode !== 'connected') {
    return (
      <div className="animate-fade-in">
        <PageHeader
          number="05"
          label="Monitor"
          title="Continuous monitoring needs connected systems."
          subtitle="Your first risk check is a snapshot of the documents you chose. Connect your systems and Policeye warns you when something changes: new hires, more stock, a new webshop, a policy renewal."
        />
        <Card tone="blue" className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="flex items-center gap-3 text-[15px] text-navy">
            <Lock className="h-5 w-5 text-accent" /> Early warning is part of the Monitor plan.
          </div>
          <div className="flex gap-3">
            <ButtonLink to="/plans" variant="secondary">
              See plans
            </ButtonLink>
            <ButtonLink to="/connect">
              Connect your systems <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          </div>
        </Card>
      </div>
    )
  }

  const delta = before ? a.totals.uncoveredExposure.value - before.totals.uncoveredExposure.value : 0

  return (
    <div className="animate-fade-in">
      <PageHeader
        number="05"
        label="Monitor"
        title="We keep watching. You hear when the gap opens."
        subtitle="Policeye checks your connected systems every night and raises an alert when a change creates or widens a gap."
      />

      <div className="grid gap-8 xl:grid-cols-12">
        <section className="xl:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <SectionLabel>Alerts</SectionLabel>
            <span className="text-[12px] text-muted">
              {alerts.length} alerts{unseen.length ? ` · ${unseen.length} new` : ''}
            </span>
          </div>
          <div className="space-y-3">
            {alerts.map((x) => (
              <AlertCard key={x.id} alert={x} isNew={unseen.includes(x.id)} />
            ))}
          </div>
        </section>

        <aside className="space-y-6 xl:col-span-5">
          <Card tone="navy" className="p-5">
            <div className="mb-3 flex items-center gap-2">
              <Zap className="h-4 w-4 text-sky" aria-hidden />
              <span className="label-caps text-sky">Live demo</span>
            </div>
            {state.changeSimulated ? (
              <>
                <div className="text-[18px] font-bold">Change detected {state.changeSimulatedAt && formatDateTime(state.changeSimulatedAt)}</div>
                <p className="mt-1 text-[14px] text-sky">
                  {simulatedChange.label}. Policeye recalculated every risk: uncovered exposure {delta >= 0 ? '+' : ''}
                  {chf(delta)}.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <ButtonLink to="/dashboard" variant="onNavy">
                    See updated dashboard <ArrowRight className="h-4 w-4" />
                  </ButtonLink>
                </div>
                <p className="mt-3 text-[11px] text-sky">To run it again, use Demo mode → Reset all data.</p>
              </>
            ) : (
              <>
                <div className="text-[18px] font-bold">Simulate a change in the company</div>
                <p className="mt-1 text-[14px] text-sky">
                  {simulatedChange.label}: what happens in bexio and payroll when the business grows.
                </p>
                <Button variant="onNavy" size="lg" className="mt-4 w-full" onClick={simulateChange}>
                  <Zap className="h-4 w-4" /> Simulate change
                </Button>
              </>
            )}
          </Card>

          <Card className="p-5">
            <SectionLabel className="mb-3">Watched indicators</SectionLabel>
            <ul className="divide-y divide-line">
              {a.indicators.map((i) => (
                <IndicatorRow key={i.id} indicator={i} />
              ))}
            </ul>
            <p className="mt-3 text-[12px] text-muted">Checked every night from bexio, payroll, Microsoft 365 and your policies.</p>
          </Card>
        </aside>
      </div>
    </div>
  )
}

const SEV_ICON = { high: TriangleAlert, medium: CircleAlert, low: CircleCheck }

function AlertCard({ alert: x, isNew }: { alert: AlertItem; isNew: boolean }) {
  const Icon = SEV_ICON[x.severity]
  const kind = (['bexio', 'payroll', 'm365', 'policies'].includes(x.source) ? x.source : 'model') as SourceKind
  return (
    <Card className={cx('p-4', x.fromChange && 'border-accent', isNew && x.fromChange && 'animate-flash')}>
      <div className="flex gap-3">
        <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center', x.fromChange ? 'bg-navy text-white' : 'bg-card text-accent')}>
          {x.source === 'model' ? <Bell className="h-4 w-4" /> : <SourceIcon kind={kind} className="h-4 w-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-bold text-navy">{x.title}</span>
            {isNew && <Badge tone="navy">New</Badge>}
            <span className={cx('ml-auto inline-flex items-center gap-1 text-[11px] font-semibold uppercase', `text-${x.severity}`)}>
              <Icon className="h-3.5 w-3.5" /> {x.severity}
            </span>
          </div>
          <p className="mt-0.5 text-[13px] leading-relaxed text-body">{x.detail}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
            <span className="text-muted">
              {x.fromChange ? formatDateTime(x.date) : formatDate(x.date)} · {sourceName(x.source)}
            </span>
            {x.riskIds.map((id) => (
              <Link key={id} to={`/risks/${id}`} className="font-semibold text-accent hover:text-navy">
                {RISK_META[id].name} →
              </Link>
            ))}
          </div>
        </div>
      </div>
    </Card>
  )
}

function sourceName(s: string) {
  return { bexio: 'bexio', payroll: 'Payroll (Swissdec)', m365: 'Microsoft 365', policies: 'Policies', model: 'Policeye' }[s] ?? s
}

function IndicatorRow({ indicator: i }: { indicator: Indicator }) {
  const ok = i.status === 'ok'
  const Icon = ok ? CircleCheck : SEV_ICON[i.status as 'high' | 'medium' | 'low']
  const content = (
    <div className="flex items-center gap-3 py-2.5">
      <Icon className={cx('h-4 w-4 shrink-0', ok ? 'text-low' : `text-${i.status}`)} aria-label={ok ? 'OK' : i.status} />
      <div className="min-w-0 flex-1">
        <div className="text-[13px] text-navy">{i.label}</div>
        <div className="text-[11px] text-muted">{i.source.label}</div>
      </div>
      <div className="text-right">
        <div className="num text-[14px] font-semibold text-navy">{i.value}</div>
        <div className="text-[11px] text-muted">{i.reference}</div>
      </div>
    </div>
  )
  return <li>{i.riskId ? <Link to={`/risks/${i.riskId}`} className="block hover:bg-canvas">{content}</Link> : content}</li>
}
