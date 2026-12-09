import {
  BookOpen,
  Calculator,
  FileText,
  Monitor,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tag,
  UserCheck,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { formatInput, formatValue } from '../logic/figures'
import type { Figure, InputFormat, Source, SourceKind } from '../logic/types'
import { cx } from './ui'

const SOURCE_STYLE: Record<SourceKind, { icon: LucideIcon; name: string }> = {
  bexio: { icon: BookOpen, name: 'bexio' },
  payroll: { icon: Users, name: 'Payroll' },
  m365: { icon: Monitor, name: 'Microsoft 365' },
  policies: { icon: ShieldCheck, name: 'Policies' },
  document: { icon: FileText, name: 'Document' },
  user: { icon: UserCheck, name: 'You' },
  estimate: { icon: Sparkles, name: 'Estimate' },
  model: { icon: SlidersHorizontal, name: 'Risk model' },
  quote: { icon: Tag, name: 'Quote' },
}

export function SourceIcon({ kind, className }: { kind: SourceKind; className?: string }) {
  const Icon = SOURCE_STYLE[kind]?.icon ?? Calculator
  return <Icon className={className ?? 'h-3.5 w-3.5'} aria-hidden />
}

/** Small tag showing where a number comes from. */
export function SourceTag({ source, className }: { source: Source; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex max-w-full items-center gap-1 text-[11px] leading-tight',
        source.kind === 'estimate' ? 'text-medium' : 'text-muted',
        className,
      )}
      title={source.label}
    >
      <SourceIcon kind={source.kind} className="h-3 w-3 shrink-0" />
      <span className="truncate">{source.label}</span>
    </span>
  )
}

/**
 * A number with a dotted underline. Click it to see "How we calculated this":
 * the formula, the calculation with numbers, every input and its source.
 */
export function FigureValue({
  figure,
  format = 'chf',
  className,
  children,
}: {
  figure: Figure
  format?: InputFormat
  className?: string
  /** Custom rendering of the value (defaults to the formatted value). */
  children?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setOpen((o) => !o)
        }}
        title="How we calculated this"
        aria-expanded={open}
        className={cx(
          'cursor-help rounded-[1px] text-left underline decoration-current/35 decoration-dotted underline-offset-[5px] transition-colors hover:decoration-current',
          className,
        )}
      >
        {children ?? formatValue(figure.value, format)}
      </button>
      {open && <CalcPopover figure={figure} format={format} anchor={btnRef.current} onClose={() => setOpen(false)} />}
    </>
  )
}

function CalcPopover({
  figure,
  format,
  anchor,
  onClose,
}: {
  figure: Figure
  format: InputFormat
  anchor: HTMLElement | null
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const WIDTH = 440

  useLayoutEffect(() => {
    if (!anchor) return
    const place = () => {
      const r = anchor.getBoundingClientRect()
      const h = ref.current?.offsetHeight ?? 300
      const left = Math.min(Math.max(12, r.left), window.innerWidth - WIDTH - 12)
      const below = r.bottom + 8
      const top = below + h > window.innerHeight - 12 && r.top - h - 8 > 12 ? r.top - h - 8 : below
      setPos({ top, left })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [anchor])

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current?.contains(e.target as Node) || anchor?.contains(e.target as Node)) return
      onClose()
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [anchor, onClose])

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label="How we calculated this"
      onClick={(e) => e.stopPropagation()}
      style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: WIDTH }}
      className="animate-fade-in fixed z-50 border border-line bg-white p-5 text-left font-normal text-body shadow-[0_12px_32px_rgba(22,34,63,0.14)]"
    >
      <div className="label-caps mb-2">How we calculated this</div>
      <div className="text-[14px] leading-snug font-semibold text-navy">{figure.formula}</div>
      <div className="num mt-1.5 text-[14px] text-navy">
        {figure.calculation} <span className="text-muted">=</span>{' '}
        <span className="font-bold">{formatValue(figure.value, format)}</span>
      </div>

      {figure.inputs.length > 0 && (
        <table className="mt-4 w-full border-t border-line text-[12.5px]">
          <tbody>
            {figure.inputs.map((i, idx) => (
              <tr key={idx} className="border-b border-line align-top">
                <td className="py-1.5 pr-3">
                  <div className="text-navy">{i.label}</div>
                  <SourceTag source={i.source} className="mt-0.5" />
                </td>
                <td className="num py-1.5 text-right font-semibold whitespace-nowrap text-navy">{formatInput(i)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {figure.note && <p className="mt-3 text-[12px] leading-relaxed text-muted">{figure.note}</p>}
      <p className="mt-3 text-[11px] text-muted">Fixed rules from the risk model. The AI only reads documents and writes explanations.</p>
    </div>,
    document.body,
  )
}
