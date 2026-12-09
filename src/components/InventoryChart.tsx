import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { bexio } from '../data'
import { chf, chfShort, formatDate } from '../logic/format'

const INVENTORY = 'var(--color-chart-uncovered)'
const INSURED = 'var(--color-chart-covered)'

/** Inventory (bexio) vs stock sum insured (policy) over time: the gap opening. */
export function InventoryChart({ sumInsured, today }: { sumInsured: number; today?: number }) {
  const points = bexio.inventoryHistory.map((p) => ({ date: formatDate(p.date).slice(3), inventory: p.value, insured: sumInsured }))
  if (today !== undefined && today !== points[points.length - 1].inventory) {
    points.push({ date: 'Now', inventory: today, insured: sumInsured })
  }
  const last = points[points.length - 1]

  return (
    <div>
      <div className="mb-2 flex items-center gap-4 text-[12px] text-body">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[2px] w-4" style={{ background: INVENTORY }} /> Inventory (bexio)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[2px] w-4" style={{ background: INSURED }} /> Stock sum insured (policy)
        </span>
      </div>
      <div className="h-[190px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 12, right: 64, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="#E8EDF4" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} axisLine={false} tickLine={false} />
            <YAxis
              tickFormatter={chfShort}
              tick={{ fontSize: 11, fill: 'var(--color-muted)' }}
              axisLine={false}
              tickLine={false}
              width={40}
              domain={[0, 'auto']}
            />
            <Tooltip
              formatter={(v, name) => [chf(Number(v)), name === 'inventory' ? 'Inventory' : 'Sum insured']}
              contentStyle={{ border: '1px solid var(--color-line)', borderRadius: 0, fontSize: 12 }}
            />
            <Line
              type="monotone"
              dataKey="insured"
              stroke={INSURED}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              label={(props: { index?: number; x?: number | string; y?: number | string }) =>
                props.index === points.length - 1 ? (
                  <text x={Number(props.x) + 8} y={Number(props.y) + 4} fontSize={11} fill="var(--color-body)">
                    {chfShort(last.insured)}
                  </text>
                ) : (
                  <g />
                )
              }
            />
            <Line
              type="monotone"
              dataKey="inventory"
              stroke={INVENTORY}
              strokeWidth={2}
              dot={{ r: 4, fill: INVENTORY, stroke: '#fff', strokeWidth: 2 }}
              activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
              isAnimationActive={false}
              label={(props: { index?: number; x?: number | string; y?: number | string }) =>
                props.index === points.length - 1 ? (
                  <text x={Number(props.x) + 10} y={Number(props.y) + 4} fontSize={11} fontWeight={600} fill="var(--color-navy)">
                    {chfShort(last.inventory)}
                  </text>
                ) : (
                  <g />
                )
              }
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
