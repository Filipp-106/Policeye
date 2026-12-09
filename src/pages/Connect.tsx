import { ArrowRight, BookOpen, Check, FileText, Loader2, Lock, Monitor, Server, ShieldCheck, Users, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, ButtonLink, Card, PageHeader, SectionLabel, cx } from '../components/ui'
import { bexio, it, payroll, policies } from '../data'
import { chf, formatDate, pct } from '../logic/format'
import { useDemo } from '../state/DemoState'
import type { SourceId } from '../types'

interface Connector {
  id: SourceId
  name: string
  icon: LucideIcon
  what: string
  willRead: string[]
  steps: string[]
  read: string[]
}

const totalPremiums = policies.reduce((s, p) => s + p.premium, 0)

/** The four systems. "read" lists what the simulated connection returns (from the seed data). */
const CONNECTORS: Connector[] = [
  {
    id: 'bexio',
    name: 'bexio',
    icon: BookOpen,
    what: 'Financials and inventory',
    willRead: ['Income statement and accounts', 'Inventory and fixed assets', 'Supplier payments and approvals', 'Customer revenue'],
    steps: ['Opening bexio sign-in…', 'Granting read-only access…', 'Reading accounts and inventory…'],
    read: [
      `Revenue ${chf(bexio.incomeStatement.revenue)} (12 months)`,
      `Inventory (account 1200) ${chf(bexio.accounts[0].balance)}`,
      `New account 3420 Webshop sales since ${formatDate(bexio.webshop.launched)}`,
      `${bexio.supplierPayments.count12m} supplier payments, ${chf(bexio.supplierPayments.volume12m)}`,
      `Top 3 customers: ${pct(bexio.customers.top3Share)} of revenue`,
    ],
  },
  {
    id: 'payroll',
    name: 'Payroll (Swissdec)',
    icon: Users,
    what: 'Employees and salaries',
    willRead: ['Headcount and changes', 'Annual payroll', 'Declared payroll for insurers'],
    steps: ['Connecting via Swissdec ELM…', 'Reading payroll summary…'],
    read: [
      `${payroll.headcount} employees (${payroll.headcountHistory[0].headcount} in ${formatDate(payroll.headcountHistory[0].date).slice(3)})`,
      `Annual payroll ${chf(payroll.annualPayroll)}`,
      `${payroll.headcount - payroll.headcountHistory[0].headcount} new employees since January 2025`,
    ],
  },
  {
    id: 'm365',
    name: 'Microsoft 365 / IT',
    icon: Monitor,
    what: 'IT security and devices',
    willRead: ['Accounts and multi-factor authentication', 'Backups and devices', 'Webshop and customer data'],
    steps: ['Signing in to Microsoft 365…', 'Reading security settings and devices…'],
    read: [
      `${it.m365.accounts} accounts, MFA on ${it.m365.mfaEnabled}`,
      'Backups on an office NAS, never tested',
      `${it.devices.filter((d) => !d.supported).length} unsupported device (Windows 10)`,
      `Webshop: ${it.webshop.customerRecords} customer records, no privacy notice`,
    ],
  },
  {
    id: 'policies',
    name: 'Insurance policies',
    icon: ShieldCheck,
    what: 'All existing policies',
    willRead: ['Sums insured and deductibles', 'Exclusions', 'Premiums and renewal dates'],
    steps: ['Requesting policies from your insurers…', `Reading ${policies.length} policies…`],
    read: [
      `${policies.length} policies: ${policies.map((p) => p.type.split(' (')[0].toLowerCase()).join(', ')}`,
      `Premiums ${chf(totalPremiums)} per year`,
      `Next notice deadline ${formatDate(policies.find((p) => p.noticeDeadline)?.noticeDeadline)}`,
    ],
  },
]

const STEP_MS = 650

export function Connect() {
  const { state, connectSource, startConnected } = useDemo()
  const navigate = useNavigate()
  const [progress, setProgress] = useState<Partial<Record<SourceId, number>>>({})
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  const connect = (c: Connector) => {
    if (state.connected[c.id] || progress[c.id] !== undefined) return
    setProgress((p) => ({ ...p, [c.id]: 0 }))
    c.steps.forEach((_, i) => {
      timers.current.push(
        window.setTimeout(() => setProgress((p) => ({ ...p, [c.id]: i + 1 })), STEP_MS * (i + 1)),
      )
    })
    timers.current.push(
      window.setTimeout(() => {
        connectSource(c.id)
        setProgress((p) => {
          const next = { ...p }
          delete next[c.id]
          return next
        })
      }, STEP_MS * (c.steps.length + 1)),
    )
  }

  const allConnected = CONNECTORS.every((c) => state.connected[c.id])
  const anyRunning = Object.keys(progress).length > 0

  return (
    <div className="animate-fade-in">
      <PageHeader
        number="01"
        label="Connect"
        title="Connect once. We keep watching."
        subtitle="Read-only access to the systems you already use. Policeye reads your data, it never changes anything or makes payments."
        actions={
          !allConnected && (
            <Button size="lg" onClick={() => CONNECTORS.forEach(connect)} disabled={anyRunning && CONNECTORS.every((c) => state.connected[c.id] || progress[c.id] !== undefined)}>
              Connect all four
            </Button>
          )
        }
      />

      {state.mode === 'getToKnow' && (
        <Card tone="blue" className="mb-6 flex items-center gap-3 px-5 py-3 text-[14px] text-navy">
          <FileText className="h-4 w-4 shrink-0 text-accent" />
          Your {state.uploadedFiles.length || 3} uploaded documents are kept. Connecting replaces the estimates with live data and unlocks 3 more checks.
        </Card>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="grid gap-4 md:grid-cols-2">
          {CONNECTORS.map((c) => (
            <ConnectorTile key={c.id} c={c} connected={state.connected[c.id]} step={progress[c.id]} onConnect={() => connect(c)} />
          ))}
        </div>

        <aside className="space-y-4">
          <Card tone="navy" className="p-5">
            <div className="label-caps mb-3 text-sky">Production setup</div>
            <ul className="space-y-3 text-[13px]">
              <SetupItem icon={Server} title="Swiss-hosted" text="Data and AI run in Swiss data centres. Nothing leaves Switzerland." />
              <SetupItem icon={Lock} title="Read-only" text="Policeye can read, never write or pay. Revoke access any time." />
              <SetupItem icon={ShieldCheck} title="Encrypted" text="In transit and at rest. Used only for your risk analysis." />
            </ul>
            <p className="mt-4 border-t border-white/10 pt-3 text-[11px] text-sky">Prototype: nothing is really connected, all data is simulated.</p>
          </Card>
          <Card className="p-5 text-[13px] text-body">
            <SectionLabel className="mb-2">Prefer to start smaller?</SectionLabel>
            Upload only the documents you choose and get a first risk check.
            <ButtonLink to="/upload" variant="ghost" className="mt-2 text-[13px]">
              Get to know: upload documents <ArrowRight className="h-3.5 w-3.5" />
            </ButtonLink>
          </Card>
        </aside>
      </div>

      {allConnected && (
        <Card tone="navy" className="animate-fade-in mt-6 flex flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <div className="text-[18px] font-bold">All four systems connected.</div>
            <div className="text-[14px] text-sky">
              {state.mode === 'connected'
                ? 'Policeye is monitoring continuously.'
                : 'Policeye can now check every risk and keep watching for changes.'}
            </div>
          </div>
          <Button
            variant="onNavy"
            size="lg"
            onClick={() => {
              startConnected()
              navigate('/dashboard')
            }}
          >
            {state.mode === 'connected' ? 'Go to dashboard' : 'Run full analysis'} <ArrowRight className="h-4 w-4" />
          </Button>
        </Card>
      )}
    </div>
  )
}

function ConnectorTile({ c, connected, step, onConnect }: { c: Connector; connected: boolean; step?: number; onConnect: () => void }) {
  const running = step !== undefined
  const Icon = c.icon
  return (
    <Card className={cx('flex flex-col p-5', connected && 'border-accent')}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={cx('flex h-10 w-10 items-center justify-center', connected ? 'bg-navy text-white' : 'bg-card text-accent')}>
            <Icon className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <div className="text-[17px] font-bold text-navy">{c.name}</div>
            <div className="text-[13px] text-body">{c.what}</div>
          </div>
        </div>
        {connected && (
          <Badge tone="low">
            <Check className="h-3 w-3" /> Connected
          </Badge>
        )}
      </div>

      <div className="mt-4 flex-1 border-t border-line pt-4">
        {connected ? (
          <>
            <div className="mb-2 text-[11px] font-semibold text-muted uppercase">What we read</div>
            <ul className="animate-fade-in space-y-1.5 text-[13px] text-navy">
              {c.read.map((r) => (
                <li key={r} className="flex gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" /> {r}
                </li>
              ))}
            </ul>
          </>
        ) : running ? (
          <div className="space-y-2">
            {c.steps.map((s, i) => (
              <div key={s} className={cx('flex items-center gap-2 text-[13px]', i < step! ? 'text-navy' : i === step ? 'text-navy' : 'text-muted/60')}>
                {i < step! ? (
                  <Check className="h-3.5 w-3.5 text-accent" />
                ) : i === step ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                ) : (
                  <span className="h-3.5 w-3.5" />
                )}
                {s}
              </div>
            ))}
            <div className="h-1 w-full bg-card">
              <div className="h-1 bg-accent transition-all duration-500" style={{ width: `${(step! / c.steps.length) * 100}%` }} />
            </div>
          </div>
        ) : (
          <>
            <div className="mb-2 text-[11px] font-semibold text-muted uppercase">We will read</div>
            <ul className="space-y-1.5 text-[13px] text-body">
              {c.willRead.map((r) => (
                <li key={r}>· {r}</li>
              ))}
            </ul>
          </>
        )}
      </div>

      {!connected && (
        <Button className="mt-4 w-full" onClick={onConnect} disabled={running}>
          {running ? 'Connecting…' : `Connect ${c.name.split(' ')[0]}`}
        </Button>
      )}
      {connected && <div className="mt-4 flex items-center gap-1.5 text-[12px] text-muted"><Lock className="h-3 w-3" /> Read-only access</div>}
    </Card>
  )
}

function SetupItem({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <li className="flex gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-sky" aria-hidden />
      <span>
        <span className="font-semibold text-white">{title}.</span> <span className="text-sky">{text}</span>
      </span>
    </li>
  )
}
