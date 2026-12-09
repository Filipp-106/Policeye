import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { chf, chfShort } from '../logic/format'
import type { Risk } from '../logic/types'
import { cx } from './ui'

const COVERED = 'var(--color-chart-covered)'
const UNCOVERED = 'var(--color-chart-uncovered)'

/** Severe case per risk, split into what insurance pays and what the company pays. */
export function ExposureChart({ risks }: { risks: Risk[] }) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const data = risks.map((r, i) => ({
    name: `${i + 1}  ${r.name}`,
    covered: Math.round(r.coveredSevere.value),
    uncovered: Math.round(r.uncoveredSevere.value),
  }))

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-[12px] text-body">
          <LegendKey color={UNCOVERED} label="You pay" />
          <LegendKey color={COVERED} label="Insurance pays" />
        </div>
        <div className="flex border border-line text-[12px]" role="tablist" aria-label="Chart or table">
          {(['chart', 'table'] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={cx('px-2.5 py-1 capitalize', view === v ? 'bg-card font-semibold text-navy' : 'text-muted hover:text-navy')}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === 'chart' ? (
        <div style={{ height: data.length * 38 + 30 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 56, bottom: 0, left: 0 }} barCategoryGap={10}>
              <CartesianGrid horizontal={false} stroke="#E8EDF4" />
              <XAxis
                type="number"
                tickFormatter={chfShort}
                tick={{ fontSize: 11, fill: 'var(--color-muted)' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={176}
                tick={{ fontSize: 12, fill: 'var(--color-navy)' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip cursor={{ fill: 'rgba(63,114,181,0.06)' }} content={<ChartTooltip />} />
              <Bar dataKey="covered" stackId="a" fill={COVERED} barSize={16} stroke="#fff" strokeWidth={2} isAnimationActive={false} />
              <Bar
                dataKey="uncovered"
                stackId="a"
                fill={UNCOVERED}
                barSize={16}
                radius={[0, 4, 4, 0]}
                stroke="#fff"
                strokeWidth={2}
                isAnimationActive={false}
              >
                <LabelList
                  dataKey="uncovered"
                  position="right"
                  formatter={(v) => chfShort(Number(v))}
                  style={{ fontSize: 11, fill: 'var(--color-navy)', fontWeight: 600 }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <table className="num w-full text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-[11px] text-muted">
              <th className="py-1.5 font-semibold">Risk</th>
              <th className="py-1.5 text-right font-semibold">Insurance pays</th>
              <th className="py-1.5 text-right font-semibold">You pay</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.name} className="border-b border-line">
                <td className="py-1.5 text-navy">{d.name}</td>
                <td className="py-1.5 text-right">{chf(d.covered)}</td>
                <td className="py-1.5 text-right font-semibold text-navy">{chf(d.uncovered)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function LegendKey({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: color }} />
      {label}
    </span>
  )
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ dataKey: string; value: number }>; label?: string }) {
  if (!active || !payload?.length) return null
  const covered = payload.find((p) => p.dataKey === 'covered')?.value ?? 0
  const uncovered = payload.find((p) => p.dataKey === 'uncovered')?.value ?? 0
  return (
    <div className="border border-line bg-white px-3 py-2 text-[12px] shadow-[0_6px_16px_rgba(22,34,63,0.10)]">
      <div className="mb-1 font-semibold text-navy">{label?.replace(/^\d+\s+/, '')}</div>
      <div className="num flex justify-between gap-6">
        <span className="flex items-center gap-1.5 text-body">
          <span className="h-2 w-2 rounded-[2px]" style={{ background: UNCOVERED }} /> You pay
        </span>
        <span className="font-semibold text-navy">{chf(uncovered)}</span>
      </div>
      <div className="num flex justify-between gap-6">
        <span className="flex items-center gap-1.5 text-body">
          <span className="h-2 w-2 rounded-[2px]" style={{ background: COVERED }} /> Insurance pays
        </span>
        <span className="text-navy">{chf(covered)}</span>
      </div>
      <div className="num mt-1 flex justify-between gap-6 border-t border-line pt-1 text-muted">
        <span>Severe case</span>
        <span>{chf(covered + uncovered)}</span>
      </div>
    </div>
  )
}
