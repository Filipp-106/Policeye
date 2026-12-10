import { ArrowRight, Check, FileCheck2, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { plansIncluding } from '../logic/earnings'
import { chf, pct } from '../logic/format'
import { exposureLine, type HighExposure } from '../logic/review'
import { useDemo } from '../state/DemoState'
import { useAssessment } from '../state/useAssessment'
import { useReview } from '../state/useReview'
import { Button, cx } from './ui'

/**
 * High uncovered exposure (riskModel.checks): a clear warning with the numbers.
 * It is not a review requirement; the calm AdvisorReportHint below explains the option.
 */
export function HighExposureWarning({ exposure, className }: { exposure: HighExposure; className?: string }) {
  const a = useAssessment()
  const line = a ? exposureLine(a) : null
  return (
    <div className={cx('flex items-start gap-3 border border-medium/40 bg-medium-bg px-5 py-4', className)} role="note">
      <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-medium" aria-hidden />
      <div>
        <div className="text-[15px] font-bold text-navy">{exposure.message}</div>
        {line && (
          <div className="mt-0.5 text-[13px] text-body">
            If this risk hits, the company pays this itself. That is more than {pct(line.share)} of annual revenue ({chf(line.value)}). The measures below
            reduce it.
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * Calm, secondary hint after the measures (never in the PDF):
 * plans without advisor-reviewed reports get the upgrade line, Monitor + Advisor gets "request advisor review".
 */
export function AdvisorReportHint({ className }: { className?: string }) {
  const { state, setReportType } = useDemo()
  const { advisorIncluded } = useReview()
  const requested = state.report.type === 'advisor'

  return (
    <div className={cx('flex flex-wrap items-center justify-between gap-3 border border-line bg-canvas px-5 py-4 text-[13px] text-body print:hidden', className)}>
      <div className="flex min-w-0 items-start gap-3">
        <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
        {advisorIncluded ? (
          <span>
            <b className="text-navy">Included in your plan:</b>{' '}
            {requested ? 'advisor review requested for your risk report.' : 'request advisor review. A licensed advisor reviews and signs the report.'}
          </span>
        ) : (
          <span>
            Planning to show this report to your bank, auditor or board? With {plansIncluding('advisorReviewedReport')}, a licensed advisor reviews and signs the
            report.
          </span>
        )}
      </div>
      {advisorIncluded ? (
        requested ? (
          <Link to="/report" className="inline-flex items-center gap-1 font-semibold text-accent hover:text-navy">
            <Check className="h-4 w-4" /> Open report <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <Button variant="secondary" size="sm" onClick={() => setReportType('advisor')}>
            Request advisor review
          </Button>
        )
      ) : (
        <Link to="/plans" className="inline-flex items-center gap-1 font-semibold whitespace-nowrap text-accent hover:text-navy">
          See plans <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  )
}
