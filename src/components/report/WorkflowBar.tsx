import { ArrowRight, BadgeCheck, Check, ExternalLink, Loader2, Lock, PenLine, RotateCcw, Stamp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { RECIPIENTS } from '../../data/brandingPresets'
import { reportStatuses, statusIndex } from '../../logic/reportWorkflow'
import { useDemo } from '../../state/DemoState'
import type { RecipientId } from '../../types'
import { Button, Card, cx } from '../ui'
import type { ReportLook } from './look'

/**
 * Above the report, never printed: who the report is for, the status and the next action.
 * Self-assessment: Draft → Signed by company → Final. Advisor-reviewed: Draft → Reviewed by advisor → Signed by company → Final.
 */
export function WorkflowBar({
  look,
  signBlocked,
  onAdvisor,
  onManagement,
  onFinalize,
  finalizing,
  finalizeError,
}: {
  look: ReportLook
  /** Advisor review required: the company signs once the client chose one of the review options. */
  signBlocked: boolean
  onAdvisor: () => void
  onManagement: () => void
  onFinalize: () => void
  finalizing: boolean
  finalizeError: string | null
}) {
  const { state, setRecipient } = useDemo()
  const r = state.report
  const steps = reportStatuses(r.type)
  const current = statusIndex(r.status, r.type)
  const companySignsNow = r.type === 'self' ? r.status === 'draft' : r.status === 'reviewed'

  return (
    <div className="mb-6 space-y-3 print:hidden">
      {r.status === 'draft' && r.resetReason && (
        <div className="flex items-start gap-2 bg-medium-bg px-4 py-3 text-[13px] text-medium">
          <RotateCcw className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <b>Back to draft{r.version > 1 ? `, now version ${r.version}` : ''}.</b> {r.resetReason}{' '}
            {r.type === 'advisor' ? 'The advisor and the company need to sign again.' : 'The company needs to sign again.'}
          </span>
        </div>
      )}

      <Card className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 p-4">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-2" aria-label="Report status">
          {steps.map((s, i) => {
            const done = i < current || r.status === 'final'
            const here = i === current
            return (
              <li key={s.id} className="flex items-center gap-2">
                {i > 0 && <span className={cx('h-px w-5', i <= current ? 'bg-accent' : 'bg-line')} aria-hidden />}
                <span
                  className={cx(
                    'flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold',
                    done ? 'bg-accent text-white' : here ? 'bg-navy text-white' : 'border border-line bg-white text-muted',
                  )}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span className={cx('text-[13px]', here ? 'font-bold text-navy' : done ? 'text-navy' : 'text-muted')} aria-current={here ? 'step' : undefined}>
                  {s.label}
                </span>
              </li>
            )
          })}
        </ol>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[13px] text-body">
            Prepared for
            <select
              value={r.recipient}
              onChange={(e) => setRecipient(e.target.value as RecipientId)}
              className="h-9 rounded-[2px] border border-line bg-white px-2 text-[13px] font-semibold text-navy focus:border-accent focus:outline-none"
            >
              {RECIPIENTS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          {r.type === 'advisor' && r.status === 'draft' && (
            <Button variant="navy" onClick={onAdvisor}>
              <BadgeCheck className="h-4 w-4" /> Advisor review
            </Button>
          )}
          {companySignsNow && (
            <Button variant="navy" onClick={onManagement} disabled={signBlocked} title={signBlocked ? 'Choose one of the review options above first' : undefined}>
              <PenLine className="h-4 w-4" /> Company signature
            </Button>
          )}
          {r.status === 'signed' && (
            <Button onClick={onFinalize} disabled={finalizing}>
              {finalizing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Stamp className="h-4 w-4" />} Issue final report
            </Button>
          )}
          {r.status === 'final' && r.reportId && (
            <Link
              to={`/verify/${r.reportId}`}
              className="inline-flex h-10 items-center gap-2 rounded-[2px] border border-line bg-white px-4 text-[14px] font-semibold text-navy hover:border-accent hover:text-accent"
            >
              <ExternalLink className="h-4 w-4" /> Open verify page
            </Link>
          )}
        </div>
      </Card>
      {companySignsNow && signBlocked && <p className="text-[12px] text-muted">The company can sign once you have chosen one of the review options above.</p>}
      {finalizeError && <p className="text-[12px] font-semibold text-high">{finalizeError}</p>}
      {r.status !== 'draft' && (
        <p className="text-[12px] text-muted">Changing the recipient or any data in the report sends it back to Draft. Branding changes only the look and keeps the signatures.</p>
      )}
      {!look.access.enabled && (
        <p className="flex items-start gap-2 text-[12px] text-body">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
          <span>
            Your own logo, colours and font on the report: <b className="text-navy">Branded report</b>, included in {look.access.includedIn}.{' '}
            <Link to="/plans" className="font-semibold text-accent hover:text-navy">
              See plans <ArrowRight className="inline h-3 w-3" />
            </Link>
          </span>
        </p>
      )}
    </div>
  )
}
