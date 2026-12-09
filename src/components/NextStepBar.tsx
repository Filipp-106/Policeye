import { ArrowLeft, ArrowRight, Zap } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { Assessment } from '../logic/types'
import { useDemo } from '../state/DemoState'
import { useAssessment } from '../state/useAssessment'
import type { DemoState } from '../types'
import { STEPS } from './steps'
import { Button, cx } from './ui'

interface Action {
  label: string
  to?: string
  onClick?: () => void
}

interface StepNav {
  /** 0-5 for the six steps, null for screens outside the flow (plans). */
  stepIndex: number | null
  title: string
  hint: string
  back?: Action
  next?: Action
  /** Shown instead of a next button when the user must do something on the screen first. */
  blockedHint?: string
  secondary?: Action & { icon?: 'zap' }
}

const HINTS = ['Your data, read-only', 'Every risk in CHF', 'Mitigate, control, insure or accept', 'Fair prices, disclosed commission', 'Early warning', 'One click, one report']

/**
 * Bottom bar on every screen: where you are, Back, and one clear Next button.
 * The next step follows the solution slide: Connect → Quantify → Treat → Price → Monitor → Report.
 */
export function NextStepBar() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const demo = useDemo()
  const a = useAssessment()
  const nav = stepNav(pathname, search, demo.state, a, {
    runFirstCheck: () => {
      demo.startGetToKnow()
      navigate('/dashboard')
    },
    runFullAnalysis: () => {
      demo.startConnected()
      navigate('/dashboard')
    },
    simulateChange: demo.simulateChange,
  })

  const go = (action: Action) => {
    if (action.onClick) action.onClick()
    else if (action.to) navigate(action.to)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 shadow-[0_-6px_20px_rgba(22,34,63,0.06)] backdrop-blur print:hidden">
      <div className="mx-auto flex h-[68px] max-w-[1320px] items-center gap-4 px-4 sm:px-6 lg:px-8">
        {nav.back ? (
          <Button variant="secondary" onClick={() => go(nav.back!)} className="shrink-0" aria-label={`Back: ${nav.back.label}`}>
            <ArrowLeft className="h-4 w-4" /> <span className="hidden md:inline">Back</span>
          </Button>
        ) : (
          <span className="w-0" />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {nav.stepIndex !== null && (
              <span className="num text-[11px] font-bold tracking-[0.12em] text-accent uppercase">
                Step {nav.stepIndex + 1} of {STEPS.length}
              </span>
            )}
            <span className="truncate text-[14px] font-semibold text-navy">{nav.title}</span>
            <span className="hidden truncate text-[13px] text-muted lg:inline">· {nav.hint}</span>
          </div>
          {nav.stepIndex !== null && (
            <div className="mt-1.5 flex max-w-[260px] gap-1" aria-hidden>
              {STEPS.map((s, i) => (
                <span key={s.number} className={cx('h-1 flex-1 rounded-full', i <= nav.stepIndex! ? 'bg-accent' : 'bg-card')} />
              ))}
            </div>
          )}
        </div>

        {nav.secondary && (
          <Button variant="secondary" onClick={() => go(nav.secondary!)} className="hidden shrink-0 sm:inline-flex">
            {nav.secondary.icon === 'zap' && <Zap className="h-4 w-4 text-accent" />}
            {nav.secondary.label}
          </Button>
        )}
        {nav.next ? (
          <Button size="lg" onClick={() => go(nav.next!)} className="shrink-0">
            <span className="max-w-[46vw] truncate">{nav.next.label}</span> <ArrowRight className="h-4 w-4" />
          </Button>
        ) : nav.blockedHint ? (
          <span className="max-w-[48%] shrink-0 text-right text-[13px] text-muted">{nav.blockedHint}</span>
        ) : null}
      </div>
    </div>
  )
}

function stepNav(
  pathname: string,
  search: string,
  state: DemoState,
  a: Assessment | null,
  run: { runFirstCheck: () => void; runFullAnalysis: () => void; simulateChange: () => void },
): StepNav {
  const step = (i: number) => ({ stepIndex: i, title: STEPS[i].label, hint: HINTS[i] })
  const start: Action = { label: 'Start: upload documents', to: '/upload' }
  const connected = state.mode === 'connected'

  if (pathname.startsWith('/upload')) {
    if (state.mode !== 'none') return { ...step(0), back: { label: 'Start page', to: '/' }, next: { label: 'Next: your risk check', to: '/dashboard' } }
    if (state.extraction) return { ...step(0), back: { label: 'Start page', to: '/' }, next: { label: 'Next: run first risk check', onClick: run.runFirstCheck } }
    return { ...step(0), back: { label: 'Start page', to: '/' }, blockedHint: 'Choose your documents, or click “Use sample documents”, to continue' }
  }

  if (pathname.startsWith('/connect')) {
    const all = Object.values(state.connected).every(Boolean)
    const back = { label: state.mode === 'getToKnow' ? 'Dashboard' : 'Start page', to: state.mode === 'getToKnow' ? '/dashboard' : '/' }
    if (connected) return { ...step(0), back, next: { label: 'Next: every risk in CHF', to: '/dashboard' } }
    if (all) return { ...step(0), back, next: { label: 'Next: run full analysis', onClick: run.runFullAnalysis } }
    return { ...step(0), back, blockedHint: 'Connect the four systems above (or “Connect all four”) to continue' }
  }

  if (!a) {
    const idx = Math.max(0, STEPS.findIndex((s) => s.match.some((m) => pathname.startsWith(m))))
    if (pathname.startsWith('/plans')) return { stepIndex: null, title: 'Plans & pricing', hint: 'Start free, upgrade any time', back: { label: 'Start page', to: '/' }, next: start }
    return { ...step(idx), back: { label: 'Start page', to: '/' }, next: start }
  }

  if (pathname.startsWith('/dashboard')) {
    return {
      ...step(1),
      back: { label: connected ? 'Connect' : 'Your documents', to: connected ? '/connect' : '/upload' },
      // "Get to know": connecting unlocks the full picture, so it is the main next step.
      secondary: connected ? undefined : { label: 'Treat your top risk', to: '/treat' },
      next: connected ? { label: 'Next: treat your top risk', to: '/treat' } : { label: 'Next: connect for the full picture', to: '/connect' },
    }
  }

  if (pathname.startsWith('/risks') || pathname.startsWith('/treat')) {
    const id = pathname.split('/')[2]
    const idx = a.risks.findIndex((r) => r.id === id)
    const risk = a.risks[idx]
    const nextRisk = idx >= 0 ? a.risks[idx + 1] : undefined
    const line = risk?.options.find((o) => o.id === risk.recommendedOptionId)?.line
    return {
      ...step(2),
      back: { label: 'Dashboard', to: '/dashboard' },
      secondary: nextRisk ? { label: `Next risk: ${nextRisk.name}`, to: `/risks/${nextRisk.id}` } : undefined,
      next: line ? { label: 'Next: compare insurers', to: `/price?line=${line}` } : { label: 'Next: fair insurance prices', to: '/price' },
    }
  }

  if (pathname.startsWith('/price')) {
    const line = new URLSearchParams(search).get('line')
    const fromRisk = line ? a.lines[line as keyof typeof a.lines]?.riskId : undefined
    return {
      ...step(3),
      back: { label: 'Risk detail', to: fromRisk ? `/risks/${fromRisk}` : '/treat' },
      next: connected ? { label: 'Next: early warning', to: '/monitor' } : { label: 'Next: your risk report', to: '/report' },
    }
  }

  if (pathname.startsWith('/monitor')) {
    return {
      ...step(4),
      back: { label: 'Price', to: '/price' },
      secondary: connected && !state.changeSimulated ? { label: 'Simulate change', onClick: run.simulateChange, icon: 'zap' } : undefined,
      next: { label: 'Next: generate the risk report', to: '/report' },
    }
  }

  if (pathname.startsWith('/report')) {
    return {
      ...step(5),
      back: { label: 'Monitor', to: '/monitor' },
      secondary: { label: 'Back to dashboard', to: '/dashboard' },
      next: { label: 'Next: plans & pricing', to: '/plans' },
    }
  }

  // Plans (outside the six steps)
  return {
    stepIndex: null,
    title: 'Plans & pricing',
    hint: 'Start free, upgrade any time',
    back: { label: 'Report', to: '/report' },
    next: { label: 'Go to your dashboard', to: '/dashboard' },
  }
}
