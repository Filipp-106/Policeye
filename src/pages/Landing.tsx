import { ArrowRight, FileUp, Plug, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Wordmark } from '../components/ui'
import { useDemo } from '../state/DemoState'

/** Start screen in the style of the deck's title slide. */
export function Landing() {
  const { state } = useDemo()
  const base = import.meta.env.BASE_URL

  return (
    <div className="flex min-h-screen flex-col bg-navy text-white">
      <div className="mx-auto flex w-full max-w-[1180px] flex-1 flex-col px-8 pt-8 pb-6">
        <div className="flex items-center justify-between text-[13px] text-sky">
          <span className="num text-[22px] font-bold text-white">01</span>
          <span>AI risk monitor for Swiss SMEs</span>
        </div>

        <div className="mt-8 md:mt-10">
          <h1 className="text-[64px] leading-[0.95] md:text-[104px]">
            <Wordmark tone="dark" />
          </h1>
          <p className="mt-5 text-[22px] font-bold text-white md:text-[26px]">
            See the <span className="text-sky">gap</span> before it costs.
          </p>
        </div>

        <img
          src={`${base}brand/eye-banner.jpg`}
          alt="Policeye eye watching over company data"
          className="mt-7 h-[130px] w-full object-cover md:h-[160px]"
        />

        <div className="mt-8">
          <div className="label-caps mb-3 text-sky">Start your risk check</div>
          <div className="grid gap-4 md:grid-cols-2">
            <EntryTile
              to="/connect"
              icon={<Plug className="h-5 w-5" />}
              title="Connect your systems"
              lead="Full, continuous monitoring."
              detail="bexio · payroll (Swissdec) · Microsoft 365 · insurance policies. Read-only access."
              cta="Connect"
            />
            <EntryTile
              to="/upload"
              icon={<FileUp className="h-5 w-5" />}
              title="Get to know: upload documents"
              lead="Only the documents you choose."
              detail="For example an insurance policy or an inventory list. No system access. Upgrade any time."
              cta="Upload documents"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 text-[13px] text-sky">
          <span>Demo company: Holzbau Brunner GmbH · carpentry · Winterthur · 9 employees</span>
          {state.mode !== 'none' && (
            <Link to="/dashboard" className="flex items-center gap-1.5 font-semibold text-white hover:text-sky">
              Continue where you left off <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-3 px-8 py-3 text-[12px] text-sky">
          <span>Prototype · simulated data and AI</span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Production setup: data and AI hosted in Switzerland
          </span>
        </div>
      </footer>
    </div>
  )
}

function EntryTile({
  to,
  icon,
  title,
  lead,
  detail,
  cta,
}: {
  to: string
  icon: ReactNode
  title: string
  lead: string
  detail: string
  cta: string
}) {
  return (
    <Link
      to={to}
      className="group flex flex-col justify-between gap-5 rounded-[2px] bg-card p-5 text-navy transition-colors hover:bg-white"
    >
      <div>
        <div className="mb-4 flex h-10 w-10 items-center justify-center bg-navy text-white">{icon}</div>
        <div className="text-[22px] leading-tight font-bold">{title}</div>
        <div className="mt-2 text-[15px] font-semibold text-accent">{lead}</div>
        <div className="mt-1 text-[14px] leading-relaxed text-body">{detail}</div>
      </div>
      <span className="flex items-center gap-2 text-[14px] font-semibold text-accent group-hover:text-navy">
        {cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  )
}
