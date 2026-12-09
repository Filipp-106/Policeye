import { ArrowRight, ChevronRight, X, Zap } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { alerts as alertData, simulatedChange } from '../data'
import { buildAlerts } from '../logic/alerts'
import { useDemo } from '../state/DemoState'
import { useAssessment } from '../state/useAssessment'
import { DemoMenu } from './DemoMenu'
import { Badge, EyeLogo, Wordmark, cx } from './ui'

/** The six steps of the solution slide. Each screen belongs to one step. */
export const STEPS = [
  { number: '01', label: 'Connect', to: '/connect', match: ['/connect', '/upload'] },
  { number: '02', label: 'Quantify', to: '/dashboard', match: ['/dashboard'] },
  { number: '03', label: 'Treat', to: '/treat', match: ['/treat', '/risks'] },
  { number: '04', label: 'Price', to: '/price', match: ['/price'] },
  { number: '05', label: 'Monitor', to: '/monitor', match: ['/monitor'] },
  { number: '06', label: 'Report', to: '/report', match: ['/report'] },
] as const

export function AppShell() {
  const { pathname } = useLocation()
  const { state } = useDemo()
  const a = useAssessment()
  const unseenAlerts = useMemo(
    () => buildAlerts(state, a).filter((x) => !state.seenAlertIds.includes(x.id)).length,
    [state, a],
  )

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-3 px-4 sm:gap-6 sm:px-6 lg:px-8">
          <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="Policeye start page">
            <EyeLogo className="h-8 w-8" />
            <Wordmark className="hidden text-[22px] sm:inline" />
          </Link>

          <nav aria-label="Steps" className="flex min-w-0 flex-1 items-center justify-center overflow-x-auto">
            <ol className="flex items-center">
              {STEPS.map((step, i) => {
                const active = step.match.some((m) => pathname.startsWith(m))
                return (
                  <li key={step.number} className="flex items-center">
                    {i > 0 && <ChevronRight aria-hidden className="mx-0.5 hidden h-3.5 w-3.5 shrink-0 text-sky sm:block" />}
                    <Link
                      to={step.to}
                      aria-current={active ? 'step' : undefined}
                      className={cx(
                        'flex items-baseline gap-1.5 rounded-[2px] px-2 py-1.5 text-[14px] whitespace-nowrap transition-colors sm:px-2.5',
                        active ? 'bg-card font-semibold text-navy' : 'text-muted hover:text-navy',
                      )}
                    >
                      <span className={cx('num text-[11px] font-bold', active ? 'text-accent' : 'text-sky')}>
                        {step.number}
                      </span>
                      <span className="hidden md:inline">{step.label}</span>
                      {step.number === '05' && unseenAlerts > 0 && (
                        <span className="num ml-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center self-center rounded-full bg-high px-1 text-[10px] font-bold text-white">
                          {unseenAlerts}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ol>
          </nav>

          <div className="flex shrink-0 items-center gap-4">
            {state.mode !== 'none' && (
              <div className="hidden text-right leading-tight xl:block">
                <div className="text-[13px] font-semibold text-navy">Holzbau Brunner GmbH</div>
                <div className="text-[11px] text-muted">Winterthur · carpentry</div>
              </div>
            )}
            {state.mode !== 'none' && (
              <span className="hidden sm:block">
                {state.mode === 'getToKnow' ? <Badge tone="accent">Documents only</Badge> : <Badge tone="navy">Connected</Badge>}
              </span>
            )}
            <Link
              to="/plans"
              className={cx(
                'text-[14px] font-semibold transition-colors',
                pathname.startsWith('/plans') ? 'text-navy' : 'text-accent hover:text-navy',
              )}
            >
              Plans
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-6 py-10 lg:px-8 print:max-w-none print:p-0">
        <Outlet />
      </main>

      <ChangeToast at={state.changeSimulatedAt} onMonitor={pathname.startsWith('/monitor')} />

      <footer className="border-t border-line print:hidden">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-6 py-3 text-[12px] text-muted lg:px-8">
          <span>Prototype · simulated data and AI</span>
          <DemoMenu />
        </div>
      </footer>
    </div>
  )
}

/** Short notice when "Simulate change" was applied (from any screen). */
function ChangeToast({ at, onMonitor }: { at: string | null; onMonitor: boolean }) {
  const [visible, setVisible] = useState(false)
  const previous = useRef(at)

  useEffect(() => {
    if (at && at !== previous.current) {
      setVisible(true)
      const t = window.setTimeout(() => setVisible(false), 7000)
      previous.current = at
      return () => window.clearTimeout(t)
    }
    previous.current = at
  }, [at])

  if (!visible || onMonitor) return null
  return (
    <div role="status" className="animate-fade-in fixed right-6 bottom-16 z-40 w-[360px] bg-navy p-4 text-white shadow-[0_12px_32px_rgba(22,34,63,0.25)] print:hidden">
      <div className="flex items-start gap-3">
        <Zap className="mt-0.5 h-4 w-4 shrink-0 text-sky" aria-hidden />
        <div className="flex-1">
          <div className="text-[14px] font-bold">Change detected: {simulatedChange.label}</div>
          <div className="mt-0.5 text-[13px] text-sky">All risks recalculated. {alertData.afterChange.length} new alerts.</div>
          <Link to="/monitor" className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-white hover:text-sky">
            See alerts <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <button onClick={() => setVisible(false)} aria-label="Close" className="text-sky hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
