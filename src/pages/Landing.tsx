import { ArrowRight, ShieldCheck } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { STEPS } from '../components/AppShell'
import { Wordmark, cx } from '../components/ui'
import { bexio, getPolicy, payroll } from '../data'
import { daysUntil, formatDate, pct } from '../logic/format'
import { useDemo } from '../state/DemoState'

type Tone = 'high' | 'medium' | 'info'

interface GapSignal {
  title: string
  detail: string
  tone: Tone
  /** Position around the eye on large screens (relative to the centre). */
  style: CSSProperties
}

/** The gaps Policeye finds in the demo company, computed from the seed data. */
function gapSignals(): GapSignal[] {
  const property = getPolicy('property')
  const ktg = getPolicy('ktg')
  const stockInsured = property.sumsInsured?.find((s) => s.item.startsWith('Stock'))?.amount ?? 0
  const stockValue = bexio.accounts.find((a) => a.number === '1200')?.balance ?? 0
  const undeclared = payroll.headcount - (ktg.declaredHeadcount ?? payroll.headcount)
  const days = property.noticeDeadline ? daysUntil(property.noticeDeadline) : NaN

  return [
    {
      title: `Stock insured ${pct(stockInsured / stockValue)}`,
      detail: 'Insurer pays only part of a loss',
      tone: 'medium',
      style: { left: 'calc(50% - 420px)', top: 52 },
    },
    {
      title: 'No cyber cover',
      detail: 'Webshop live, no MFA',
      tone: 'high',
      style: { left: 'calc(50% - 470px)', top: 212 },
    },
    {
      title: `${undeclared} employees not declared`,
      detail: 'No sickness benefit cover',
      tone: 'high',
      style: { right: 'calc(50% - 458px)', top: 40 },
    },
    {
      title: days > 0 ? `Notice deadline in ${days} days` : `Renewal ${formatDate(property.renewalDate)}`,
      detail: 'Time to compare prices',
      tone: 'info',
      style: { right: 'calc(50% - 420px)', top: 206 },
    },
  ]
}

const STEP_TEXT: Record<string, string> = {
  Connect: 'bexio, payroll, IT and policies, or only the documents you choose.',
  Quantify: 'Every operational risk in CHF: expected and in a bad year.',
  Treat: 'Mitigate, add a control, insure or accept. Compared in CHF.',
  Price: 'Quotes from several insurers, a fair-price benchmark, every commission disclosed.',
  Monitor: 'Alerts when the business changes: new hires, more stock, a webshop, a renewal.',
  Report: 'One click. Every recommendation signed off by a licensed advisor.',
}

/** Start screen: the Policeye eye scanning a company for gaps. */
export function Landing() {
  const { state } = useDemo()
  const signals = gapSignals()
  const logo = `${import.meta.env.BASE_URL}brand/eye-logo-180.png`
  const scrollToSteps = () => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-navy text-white">
      {/* Fine grid in the background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(169,200,238,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(169,200,238,0.06) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      <div className="relative flex min-h-screen flex-col">
        <nav className="mx-auto flex h-[72px] w-full max-w-[1296px] items-center justify-between px-6 lg:px-0">
          <Link to="/" className="flex items-center gap-2.5" aria-label="Policeye">
            <img src={logo} alt="" className="h-[34px] w-[34px] rounded-full bg-white" />
            <Wordmark tone="dark" className="text-[22px]" />
          </Link>
          <div className="flex items-center gap-6 text-[14px] font-medium text-sky sm:gap-8">
            <button onClick={scrollToSteps} className="hidden transition-colors hover:text-white sm:block">
              How it works
            </button>
            <Link to="/plans" className="transition-colors hover:text-white">
              Plans
            </Link>
            {state.mode !== 'none' && (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full border border-sky/30 px-3.5 py-1.5 text-white transition-colors hover:border-sky hover:bg-white/5"
              >
                Continue demo <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </nav>

        <main className="flex flex-1 flex-col items-center px-6 pt-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-sky/25 bg-sky/10 py-1.5 pr-3.5 pl-3 text-[13px] font-semibold text-sky">
            <span className="h-2 w-2 rounded-full bg-sky" /> AI risk monitor for Swiss SMEs
          </span>
          <h1 className="mt-5 text-[48px] leading-[1.02] font-bold tracking-[-0.035em] text-white sm:text-[64px] lg:text-[80px]">
            See the <span className="text-sky">gap</span> before it costs.
          </h1>
          <p className="mx-auto mt-4 max-w-[660px] text-[17px] leading-relaxed text-sky sm:text-[19px]">
            Your business changes every month. Your insurance cover doesn’t. Policeye watches both and tells you where they drift apart, in CHF.
          </p>

          {/* The eye, scanning for gaps */}
          <div className="relative mt-3 h-[300px] w-full max-w-[1296px] lg:h-[318px]" aria-label="Gaps Policeye found in the demo company">
            <Ring size={250} />
            <Ring size={420} />
            <Ring size={620} dashed />
            <span aria-hidden className="radar-pulse absolute top-1/2 left-1/2 h-[150px] w-[150px] rounded-full border border-sky/40" />
            <span
              aria-hidden
              className="radar-pulse absolute top-1/2 left-1/2 h-[150px] w-[150px] rounded-full border border-sky/40"
              style={{ animationDelay: '2s' }}
            />
            <div className="absolute top-1/2 left-1/2 flex h-[150px] w-[150px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-[0_0_0_10px_rgba(169,200,238,0.08),0_0_0_26px_rgba(169,200,238,0.05)]">
              <img src={logo} alt="Policeye eye" className="h-[132px] w-[132px]" />
            </div>
            {signals.map((s, i) => (
              <Signal key={s.title} signal={s} index={i} className="absolute hidden lg:flex" style={s.style} />
            ))}
          </div>

          {/* Small screens: signals as a list */}
          <div className="-mt-2 mb-6 flex max-w-[640px] flex-wrap justify-center gap-2 lg:hidden">
            {signals.map((s, i) => (
              <Signal key={s.title} signal={s} index={i} className="flex" />
            ))}
          </div>

          <div className="grid w-full max-w-[1000px] gap-4 md:grid-cols-2">
            <EntryCard
              to="/upload"
              light
              tag="Privacy first"
              title="Get to know: upload documents"
              text="Only the documents you choose. No system access."
            />
            <EntryCard to="/connect" tag="Full monitoring" title="Connect your systems" text="bexio · Swissdec payroll · Microsoft 365 · policies" />
          </div>
          <p className="mt-4 text-[13px] text-sky/80">Demo company: Holzbau Brunner GmbH · carpentry · Winterthur · 9 employees</p>
        </main>

        <footer className="mt-6 border-t border-sky/12">
          <div className="mx-auto flex max-w-[1296px] flex-wrap items-center justify-between gap-3 px-6 py-3.5 text-[12px] text-sky lg:px-0">
            <span>Prototype · simulated data and AI</span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Production setup: data and AI hosted in Switzerland
            </span>
          </div>
        </footer>
      </div>

      <section id="how-it-works" className="relative border-t border-sky/12 px-6 py-20">
        <div className="mx-auto max-w-[1296px]">
          <div className="label-caps text-sky">How it works</div>
          <h2 className="mt-3 text-[36px] leading-tight font-bold tracking-[-0.02em] text-white">From company data to risk report.</h2>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((step) => (
              <li key={step.number} className="rounded-lg border border-sky/20 bg-[#1E2D52] p-6">
                <div className="num text-[13px] font-bold text-sky">{step.number}</div>
                <div className="mt-2 text-[22px] font-bold text-white">{step.label}</div>
                <p className="mt-2 text-[14px] leading-relaxed text-sky">{STEP_TEXT[step.label]}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/upload" className="inline-flex h-12 items-center gap-2 rounded-[4px] bg-white px-6 text-[15px] font-semibold text-navy hover:bg-card">
              Start with documents <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/connect"
              className="inline-flex h-12 items-center gap-2 rounded-[4px] border border-sky/30 px-6 text-[15px] font-semibold text-white hover:border-sky"
            >
              Connect your systems
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

function Ring({ size, dashed }: { size: number; dashed?: boolean }) {
  return (
    <span
      aria-hidden
      className={cx(
        'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border',
        dashed ? 'border-dashed border-sky/12' : 'border-sky/18',
      )}
      style={{ width: size, height: size }}
    />
  )
}

const TONE_DOT: Record<Tone, string> = { high: 'bg-[#E07B70]', medium: 'bg-[#D9A441]', info: 'bg-sky' }

function Signal({ signal, index, className, style }: { signal: GapSignal; index: number; className?: string; style?: CSSProperties }) {
  return (
    <div
      className={cx(
        'signal-rise items-center gap-2.5 rounded-lg border border-sky/22 bg-[#1E2D52]/95 px-3.5 py-2.5 text-left whitespace-nowrap',
        className,
      )}
      style={{ ...style, animationDelay: `${0.4 + index * 0.35}s` }}
    >
      <span className={cx('h-2 w-2 shrink-0 rounded-full', TONE_DOT[signal.tone])} aria-hidden />
      <span>
        <span className="block text-[14px] font-bold text-white">{signal.title}</span>
        <span className="block text-[11.5px] text-sky">{signal.detail}</span>
      </span>
    </div>
  )
}

function EntryCard({ to, tag, title, text, light }: { to: string; tag: string; title: string; text: ReactNode; light?: boolean }) {
  return (
    <Link
      to={to}
      className={cx(
        'group flex items-center justify-between gap-4 rounded-lg p-6 text-left transition-colors',
        light ? 'bg-white text-navy hover:bg-card' : 'border border-sky/25 bg-[#1E2D52] text-white hover:border-sky',
      )}
    >
      <div>
        <div className={cx('text-[11px] font-bold tracking-[0.16em] uppercase', light ? 'text-accent' : 'text-sky')}>{tag}</div>
        <div className="mt-1.5 text-[21px] font-bold">{title}</div>
        <div className={cx('mt-1 text-[13.5px]', light ? 'text-body' : 'text-sky')}>{text}</div>
      </div>
      <span
        className={cx(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform group-hover:translate-x-1',
          light ? 'bg-navy text-white' : 'bg-white text-navy',
        )}
      >
        <ArrowRight className="h-[18px] w-[18px]" />
      </span>
    </Link>
  )
}
