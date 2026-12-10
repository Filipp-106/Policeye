import { BadgeCheck, Loader2, PenLine, Stamp } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import type { ReactNode } from 'react'
import { advisor } from '../../data'
import { formatDate, formatDateTime } from '../../logic/format'
import { SELF_ASSESSMENT_NOTE, shortFingerprint, verifyUrl } from '../../logic/reportWorkflow'
import type { ReportWorkflow, Signature } from '../../types'
import { Button, cx } from '../ui'
import type { ReportLook } from './look'
import { SIGNER_STATEMENT } from './SignatureModal'

/**
 * Section 7 of the report: scope statement, signatures and, once final, report ID, version, fingerprint and QR code.
 * Self-assessment: management confirmation only. Advisor-reviewed: advisor review + management confirmation.
 */
export function ReviewSection({
  look,
  report,
  generatedAt,
  basis,
  companyName,
  recommendations,
  onAdvisor,
  onManagement,
  onFinalize,
  finalizing,
  signBlocked,
}: {
  look: ReportLook
  report: ReportWorkflow
  generatedAt: string
  basis: string
  companyName: string
  /** Recommendations and insurance proposals in the report, and how many are signed off in the app. */
  recommendations: { total: number; signed: number }
  onAdvisor: () => void
  onManagement: () => void
  onFinalize: () => void
  finalizing: boolean
  /** Values read with low confidence still need the client's confirmation before the company signs. */
  signBlocked: boolean
}) {
  const final = report.status === 'final' && report.reportId
  const self = report.type === 'self'
  const management = (
    <SignatureBlock
      number={self ? 1 : 2}
      title="Management confirmation"
      statement={SIGNER_STATEMENT('management')}
      signature={report.management}
      lines={(s) => [s?.name ?? 'Name', s?.role ?? 'Role, e.g. Managing Director', companyName]}
      action={
        (self ? report.status === 'draft' : report.status === 'reviewed') ? (
          signBlocked ? (
            <span className="text-[11px] text-muted">Confirm the marked values first</span>
          ) : (
            <Button variant="navy" size="sm" onClick={onManagement}>
              <PenLine className="h-3.5 w-3.5" /> Sign for the company
            </Button>
          )
        ) : !self && report.status === 'draft' ? (
          <span className="text-[11px] text-muted">Signs after the advisor review</span>
        ) : null
      }
    />
  )

  return (
    <section className="mt-7">
      {/* Heading and scope statement stay together on one page */}
      <div className="report-keep">
      <h2 className="mb-3 text-[15px] font-bold text-(--r-ink)">7. Review and sign-off</h2>

      {self ? (
        <div className="report-keep border-l-[3px] border-(--r-secondary) bg-(--r-tint) px-4 py-3 text-[12px] leading-relaxed text-body">
          <b className="text-(--r-ink)">Scope of this report.</b> <b className="text-(--r-ink)">{SELF_ASSESSMENT_NOTE}</b> The report is based on the data{' '}
          {companyName} provided ({basis}); the company confirms that it is complete and accurate. This is not an audit opinion and not legal advice. The report is
          valid as of the report date, {formatDate(generatedAt)}; later changes in the company are not covered.
        </div>
      ) : (
        <div className="report-keep border-l-[3px] border-(--r-secondary) bg-(--r-tint) px-4 py-3 text-[12px] leading-relaxed text-body">
          <b className="text-(--r-ink)">Scope of this review.</b> The review is based on the data {companyName} provided ({basis}). The advisor checked the
          analysis and the recommendations for plausibility and completeness. This is not an audit opinion and not legal advice. The report is valid as of the report
          date, {formatDate(generatedAt)}; later changes in the company are not covered.
        </div>
      )}
      </div>

      {self ? (
        <div className="mt-4 grid grid-cols-2 gap-4">{management}</div>
      ) : (
      <div className="mt-4 grid grid-cols-2 gap-4">
        <SignatureBlock
          number={1}
          title="Advisor review"
          statement={SIGNER_STATEMENT('advisor')}
          signature={report.advisor}
          lines={(s) => [s?.name ?? advisor.name, advisor.reportTitle, s?.registerNumber ?? advisor.registerNumber]}
          note={
            report.advisor
              ? `Includes the sign-off of all ${recommendations.total} recommendations and insurance proposals in the app.`
              : `${recommendations.signed} of ${recommendations.total} recommendations and insurance proposals already signed off in the app.`
          }
          action={
            report.status === 'draft' ? (
              <Button variant="navy" size="sm" onClick={onAdvisor}>
                <BadgeCheck className="h-3.5 w-3.5" /> Review and sign as advisor
              </Button>
            ) : null
          }
        />
        {management}
      </div>
      )}

      <div className="report-keep mt-4 flex items-center gap-5 border border-line px-4 py-3">
        {final && report.reportId ? (
          <>
            <QRCodeSVG value={verifyUrl(report.reportId)} size={88} fgColor={look.theme.ink} marginSize={0} title={`Verify report ${report.reportId}`} />
            <div className="min-w-0 text-[12px] leading-relaxed">
              <div className="text-[14px] font-bold text-(--r-ink)">
                Report {report.reportId} · version {report.version} · final
              </div>
              <div>Issued {report.finalizedAt ? formatDateTime(report.finalizedAt) : '–'}</div>
              <div>
                Fingerprint (SHA-256): <span className="num font-semibold text-navy">{shortFingerprint(report.fingerprint)}</span>
              </div>
              <div className="truncate">
                Verify:{' '}
                <a href={verifyUrl(report.reportId)} className="font-semibold text-(--r-ink) underline underline-offset-2">
                  {verifyUrl(report.reportId)}
                </a>
              </div>
            </div>
          </>
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-3 text-[12px] text-muted">
            <span>Report ID, version, fingerprint and QR code for verification are added when the report is final.</span>
            {report.status === 'signed' && (
              <Button size="sm" onClick={onFinalize} disabled={finalizing} className="print:hidden">
                {finalizing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Stamp className="h-3.5 w-3.5" />} Issue final report
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

function SignatureBlock({
  number,
  title,
  statement,
  signature,
  lines,
  note,
  action,
}: {
  number: number
  title: string
  statement: string
  signature: Signature | null
  lines: (s: Signature | null) => string[]
  note?: string
  action: ReactNode
}) {
  const [l1, l2, l3] = lines(signature)
  return (
    <div className="report-keep flex flex-col border border-line p-4">
      <div className="text-[10.5px] font-bold tracking-[0.14em] text-(--r-accent-ink) uppercase">
        {number}. {title}
      </div>
      <p className="mt-1.5 text-[12px] leading-snug text-body">{statement}</p>

      <div className="mt-3 flex h-[64px] items-end">
        {signature ? (
          <img src={signature.imageDataUrl} alt={`Signature of ${signature.name}`} className="max-h-[64px] max-w-full object-contain object-left-bottom" />
        ) : (
          <div className="flex h-full w-full items-center justify-center border border-dashed border-line text-[11px] text-muted">
            <span className="print:hidden">{action ?? 'Not signed yet'}</span>
            <span className="hidden print:inline">Not signed yet</span>
          </div>
        )}
      </div>
      <div className="mt-1 border-t border-(--r-primary) pt-1.5 text-[12px] leading-snug">
        <div className={cx('font-bold', signature ? 'text-(--r-ink)' : 'text-muted')}>{l1}</div>
        <div className="text-body">{l2}</div>
        <div className="text-body">{l3}</div>
        <div className="mt-1 text-[11px] text-muted">{signature ? `Signed ${formatDateTime(signature.at)} · ${signature.method} signature` : 'Date: –'}</div>
      </div>
      {note && <p className="mt-2 text-[11px] leading-snug text-muted">{note}</p>}
    </div>
  )
}
