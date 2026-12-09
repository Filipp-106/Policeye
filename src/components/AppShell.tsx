import { ChevronRight } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useDemo } from '../state/DemoState'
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

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-6 px-6 lg:px-8">
          <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="Policeye start page">
            <EyeLogo className="h-8 w-8" />
            <Wordmark className="text-[22px]" />
          </Link>

          <nav aria-label="Steps" className="flex min-w-0 flex-1 items-center justify-center overflow-x-auto">
            <ol className="flex items-center">
              {STEPS.map((step, i) => {
                const active = step.match.some((m) => pathname.startsWith(m))
                return (
                  <li key={step.number} className="flex items-center">
                    {i > 0 && <ChevronRight aria-hidden className="mx-0.5 h-3.5 w-3.5 shrink-0 text-sky" />}
                    <Link
                      to={step.to}
                      aria-current={active ? 'step' : undefined}
                      className={cx(
                        'flex items-baseline gap-1.5 rounded-[2px] px-2.5 py-1.5 text-[14px] whitespace-nowrap transition-colors',
                        active ? 'bg-card font-semibold text-navy' : 'text-muted hover:text-navy',
                      )}
                    >
                      <span className={cx('num text-[11px] font-bold', active ? 'text-accent' : 'text-sky')}>
                        {step.number}
                      </span>
                      {step.label}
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
            {state.mode === 'getToKnow' && <Badge tone="accent">Documents only</Badge>}
            {state.mode === 'connected' && <Badge tone="navy">Connected</Badge>}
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

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-6 py-10 lg:px-8">
        <Outlet />
      </main>

      <footer className="border-t border-line print:hidden">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-6 py-3 text-[12px] text-muted lg:px-8">
          <span>Prototype · simulated data and AI</span>
          <DemoMenu />
        </div>
      </footer>
    </div>
  )
}
