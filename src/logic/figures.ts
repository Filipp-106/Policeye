/** Helpers to build explained numbers (Figure) and format their inputs. */
import { chf, formatNumber, pct } from './format'
import type { Figure, Input, InputFormat, Source } from './types'

export function input(label: string, value: number | string, format: InputFormat, source: Source): Input {
  return { label, value, format, source }
}

export function figure(value: number, formula: string, calculation: string, inputs: Input[], note?: string): Figure {
  return { value, formula, calculation, inputs, note }
}

/** A figure that is just one input (e.g. a value read from bexio). */
export function fromInput(i: Input & { value: number }, note?: string): Figure {
  return figure(i.value, i.label, formatInput(i), [i], note)
}

export function formatValue(value: number | string, format: InputFormat): string {
  if (typeof value === 'string') return value
  switch (format) {
    case 'chf':
      return chf(value)
    case 'pct':
      return pct(value)
    case 'perYear':
      return `${pct(value)} per year`
    case 'days':
      return `${formatNumber(value, value % 1 ? 1 : 0)} days`
    case 'months':
      return `${formatNumber(value, value % 1 ? 1 : 0)} months`
    case 'factor':
      return `× ${formatNumber(value, 2).replace(/\.?0+$/, '')}`
    case 'number':
      return formatNumber(value, value % 1 ? 2 : 0)
    default:
      return String(value)
  }
}

export function formatInput(i: Input): string {
  return formatValue(i.value, i.format)
}

/** Sum of figures as a new figure. */
export function sumFigures(parts: Array<{ label: string; figure: Figure }>, formula: string, source: Source): Figure {
  const value = parts.reduce((s, p) => s + p.figure.value, 0)
  return figure(
    value,
    formula,
    parts.map((p) => chf(p.figure.value)).join(' + ') || chf(0),
    parts.map((p) => input(p.label, p.figure.value, 'chf', source)),
  )
}

export function zero(formula = 'No cost'): Figure {
  return figure(0, formula, chf(0), [])
}
