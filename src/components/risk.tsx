import { ArrowRight, BadgeCheck, CircleAlert, Clock, Lock, TriangleAlert, CircleCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { riskModel } from '../config/riskModel'
import { chf } from '../logic/format'
import type { LockedRisk, Risk, Severity } from '../logic/types'
import { useDemo } from '../state/DemoState'
import { FigureValue } from './FigureValue'
import { Badge, cx } from './ui'

const SEVERITY: Record<Severity, { label: string; icon: typeof TriangleAlert }> = {
  high: { label: 'High', icon: TriangleAlert },
  medium: { label: 'Medium', icon: CircleAlert },
  low: { label: 'Low', icon: CircleCheck },
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const { label, icon: Icon } = SEVERITY[severity]
  return (
    <Badge tone={severity}>
      <Icon className="h-3 w-3" aria-hidden /> {label}
    </Badge>
  )
}

/** Thin segmented bar: covered vs uncovered share of the severe case. */
export function CoverageBar({ covered, uncovered, className }: { covered: number; uncovered: number; className?: string }) {
  const total = covered + uncovered
  const cShare = total > 0 ? covered / total : 0
  return (
    <div
      className={cx('flex h-2 w-full gap-[2px]', className)}
      role="img"
      aria-label={`Covered ${chf(covered)}, uncovered ${chf(uncovered)}`}
    >
      {cShare > 0 && <div className="h-full rounded-full bg-chart-covered" style={{ width: `${cShare * 100}%` }} />}
      {cShare < 1 && <div className="h-full flex-1 rounded-full bg-chart-uncovered" />}
    </div>
  )
}

export function SignOffStatus({ riskId, compact }: { riskId: string; compact?: boolean }) {
  const { state } = useDemo()
  const s = state.signOffs[riskId]
  if (s)
    return (
      <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-low">
        <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> {compact ? 'Signed off' : `Signed off by ${s.advisorName}`}
      </span>
    )
  return (
    <span className="inline-flex items-center gap-1 text-[12px] text-muted">
      <Clock className="h-3.5 w-3.5" aria-hidden /> Pending advisor review
    </span>
  )
}

export function RiskCard({ risk, rank, flash }: { risk: Risk; rank: number; flash?: boolean }) {
  const navigate = useNavigate()
  const recommended = risk.options.find((o) => o.id === risk.recommendedOptionId)
  return (
    <article
      onClick={() => navigate(`/risks/${risk.id}`)}
      className={cx(
        'group cursor-pointer border border-line bg-white px-5 py-4 transition-colors hover:border-accent',
        flash && 'animate-flash',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-baseline gap-3">
          <span className="num text-[13px] font-bold text-sky">{String(rank).padStart(2, '0')}</span>
          <div className="min-w-0">
            <Link
              to={`/risks/${risk.id}`}
              onClick={(e) => e.stopPropagation()}
              className="text-[16px] font-bold text-navy group-hover:text-accent"
            >
              {risk.name}
            </Link>
            <div className="mt-0.5 text-[13px] text-body">{risk.headline}</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {risk.isEstimate && <Badge tone="outline">Estimate</Badge>}
          <Badge tone="outline">{risk.category}</Badge>
          <SeverityBadge severity={risk.severity} />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 pl-7 sm:gap-4">
        <Metric label="Expected loss / year">
          <FigureValue figure={risk.eal} />
        </Metric>
        <Metric label="Severe case (1 in 20)">
          <FigureValue figure={risk.severe} />
        </Metric>
        <Metric label="Uncovered" strong>
          <FigureValue figure={risk.uncoveredSevere} />
        </Metric>
      </div>

      <div className="mt-2.5 pl-7">
        <CoverageBar covered={risk.coveredSevere.value} uncovered={risk.uncoveredSevere.value} />
        <div className="mt-2.5 flex items-center justify-between gap-4 text-[13px]">
          <span className="min-w-0 truncate">
            {recommended && (
              <>
                <span className="text-muted">Recommended: </span>
                <span className="font-semibold text-navy">{recommended.label}</span>
              </>
            )}
          </span>
          <span className="flex shrink-0 items-center gap-3">
            <SignOffStatus riskId={risk.id} compact />
            <ArrowRight className="h-4 w-4 text-accent transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </div>
      </div>
    </article>
  )
}

function Metric({ label, children, strong }: { label: string; children: ReactNode; strong?: boolean }) {
  return (
    <div>
      <div className="text-[11px] text-muted">{label}</div>
      <div className={cx('num mt-0.5 text-[17px]', strong ? 'font-bold text-navy' : 'font-semibold text-navy')}>{children}</div>
    </div>
  )
}

export function LockedRiskCard({ risk }: { risk: LockedRisk }) {
  return (
    <article className="border border-dashed border-sky bg-canvas p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <Lock className="h-3.5 w-3.5 shrink-0 translate-y-0.5 text-sky" aria-hidden />
          <div>
            <div className="text-[16px] font-bold text-navy/70">{risk.name}</div>
            <div className="mt-0.5 text-[13px] text-body">{risk.lockedReason}</div>
          </div>
        </div>
        <Badge tone="outline">Not checked</Badge>
      </div>
      <div className="mt-3 pl-7">
        <Link to="/connect" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent hover:text-navy">
          Connect to check <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  )
}

/* -------------------------------------------------------------- Matrix */

const ZONE: Record<Severity, string> = {
  high: 'bg-high-bg',
  medium: 'bg-medium-bg',
  low: 'bg-low-bg',
}

function zoneFor(score: number): Severity {
  const m = riskModel.matrix
  return score >= m.highFromScore ? 'high' : score >= m.mediumFromScore ? 'medium' : 'low'
}

/** 5 x 5 risk matrix: likelihood (rows) x impact of the uncovered severe case (columns). */
export function RiskMatrix({ risks }: { risks: Risk[] }) {
  const navigate = useNavigate()
  const lb = riskModel.matrix.likelihoodBands
  const ib = riskModel.matrix.impactBands
  const rankOf = (id: string) => risks.findIndex((r) => r.id === id) + 1

  return (
    <div>
      <div className="flex gap-2">
        <div className="flex w-5 items-center justify-center">
          <span className="-rotate-90 text-[11px] font-semibold whitespace-nowrap text-muted">Likelihood</span>
        </div>
        <div className="flex-1">
          <div className="grid grid-cols-[72px_repeat(5,1fr)] gap-[2px]">
            {[5, 4, 3, 2, 1].map((l) => (
              <MatrixRow key={l}>
                <div className="flex items-center pr-2 text-right text-[11px] leading-tight text-muted">
                  {lb.find((b) => b.level === l)?.label}
                </div>
                {[1, 2, 3, 4, 5].map((i) => {
                  const inCell = risks.filter((r) => r.likelihood === l && r.impact === i)
                  return (
                    <div key={i} className={cx('flex min-h-[46px] flex-wrap content-center items-center justify-center gap-1 p-1', ZONE[zoneFor(l * i)])}>
                      {inCell.map((r) => (
                        <button
                          key={r.id}
                          onClick={() => navigate(`/risks/${r.id}`)}
                          title={`${r.name}: ${chf(r.uncoveredSevere.value)} uncovered`}
                          className="num flex h-7 w-7 items-center justify-center rounded-full bg-navy text-[12px] font-bold text-white ring-2 ring-white transition-transform hover:scale-110"
                        >
                          {rankOf(r.id)}
                        </button>
                      ))}
                    </div>
                  )
                })}
              </MatrixRow>
            ))}
            <div />
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="pt-1.5 text-center text-[11px] leading-tight text-muted">
                {ib.find((b) => b.level === i)?.label}
              </div>
            ))}
          </div>
          <div className="mt-1 text-center text-[11px] font-semibold text-muted">Impact (uncovered severe case)</div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
        {(['high', 'medium', 'low'] as const).map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5">
            <span className={cx('h-2.5 w-2.5', ZONE[s])} /> {SEVERITY[s].label}
          </span>
        ))}
      </div>
    </div>
  )
}

function MatrixRow({ children }: { children: ReactNode }) {
  return <>{children}</>
}
