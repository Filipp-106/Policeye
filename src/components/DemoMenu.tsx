import { FastForward, Layers, RotateCcw, SlidersHorizontal, Zap } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { businessModel } from '../config/businessModel'
import { preparedExtraction, sampleFiles } from '../services/ai'
import { useDemo } from '../state/DemoState'
import { cx } from './ui'

/**
 * Small demo-mode control in the footer: easy to reach, not prominent.
 * - Simulate change: 3 new hires + inventory +40% (same as the button on the Monitor screen)
 * - Jump to fully connected state: fallback if something goes wrong during the live demo
 * - Plan: switch the client's plan to show how the report behaves in each plan (branding, advisor review)
 * - Reset all data: back to the start page with a clean state (including report branding)
 */
export function DemoMenu() {
  const { state, simulateChange, jumpToConnected, reset, setPlan } = useDemo()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useEffect(() => {
    if (!open) setConfirmReset(false)
  }, [open])

  const canSimulate = state.mode === 'connected' && !state.changeSimulated

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-[2px] px-2 py-1 text-[12px] text-muted transition-colors hover:bg-card hover:text-navy"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
        Demo mode
      </button>

      {open && (
        <div
          role="menu"
          className="animate-fade-in absolute right-0 bottom-full z-40 mb-2 w-[300px] border border-line bg-white p-1.5 shadow-[0_8px_24px_rgba(22,34,63,0.10)]"
        >
          <div className="label-caps px-3 pt-2 pb-1.5">Demo mode</div>
          <MenuItem
            icon={<Zap className="h-4 w-4" />}
            title="Simulate change"
            hint={
              state.changeSimulated
                ? 'Already applied – reset to run it again'
                : state.mode === 'connected'
                  ? '3 new hires + inventory +40%'
                  : 'Needs connected systems'
            }
            disabled={!canSimulate}
            onClick={() => {
              simulateChange()
              setOpen(false)
            }}
          />
          <MenuItem
            icon={<FastForward className="h-4 w-4" />}
            title="Jump to fully connected state"
            hint="Fallback: all systems connected, sample documents loaded"
            onClick={() => {
              jumpToConnected(sampleFiles(), preparedExtraction())
              setOpen(false)
              navigate('/dashboard')
            }}
          />
          <div className="flex items-start gap-3 px-3 py-2">
            <span className="mt-0.5 text-accent">
              <Layers className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-navy">Plan</span>
              <span className="block text-[12px] text-muted">The report follows the plan (branding, advisor review)</span>
              <span className="mt-1.5 flex flex-wrap gap-1" role="radiogroup" aria-label="Plan">
                {businessModel.plans.map((p) => (
                  <button
                    key={p.id}
                    role="radio"
                    aria-checked={state.currentPlan === p.id}
                    onClick={() => setPlan(p.id)}
                    className={cx(
                      'rounded-[2px] border px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors',
                      state.currentPlan === p.id ? 'border-navy bg-navy text-white' : 'border-line text-body hover:border-accent hover:text-accent',
                    )}
                  >
                    {p.name}
                  </button>
                ))}
              </span>
            </span>
          </div>
          <MenuItem
            icon={<RotateCcw className="h-4 w-4" />}
            title={confirmReset ? 'Click again to reset' : 'Reset all data'}
            hint="Clears the demo and report branding, returns to the start page"
            danger={confirmReset}
            onClick={() => {
              if (!confirmReset) {
                setConfirmReset(true)
                return
              }
              reset()
              setOpen(false)
              navigate('/')
            }}
          />
        </div>
      )}
    </div>
  )
}

function MenuItem({
  icon,
  title,
  hint,
  onClick,
  disabled,
  danger,
}: {
  icon: ReactNode
  title: string
  hint: string
  onClick: () => void
  disabled?: boolean
  danger?: boolean
}) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      disabled={disabled}
      className={cx(
        'flex w-full items-start gap-3 rounded-[2px] px-3 py-2 text-left transition-colors',
        disabled ? 'opacity-50' : 'hover:bg-canvas',
      )}
    >
      <span className={cx('mt-0.5', danger ? 'text-high' : 'text-accent')}>{icon}</span>
      <span>
        <span className={cx('block text-[13px] font-semibold', danger ? 'text-high' : 'text-navy')}>{title}</span>
        <span className="block text-[12px] text-muted">{hint}</span>
      </span>
    </button>
  )
}
