import { QRCodeSVG } from 'qrcode.react'
import { recipientLabel } from '../../data/brandingPresets'
import { formatDate, formatDateTime } from '../../logic/format'
import { REPORT_TYPES, statusLabel, verifyUrl } from '../../logic/reportWorkflow'
import type { ReportWorkflow } from '../../types'
import { cx } from '../ui'
import { BrandLogo, ReportFooterLine, StatusPill, themeStyle, type ReportLook } from './look'

/**
 * Page 1 of the risk report, in the client's corporate design.
 * Also used, scaled down, as the live preview in the branding panel.
 */
export function ReportCover({
  look,
  report,
  generatedAt,
  companyLine,
  basis,
  className,
}: {
  look: ReportLook
  report: ReportWorkflow
  generatedAt: string
  companyLine: string
  basis: string
  className?: string
}) {
  const { branding, theme, font } = look
  const final = report.status === 'final' && report.reportId
  const status = final
    ? `Final · ${report.reportId} · version ${report.version}`
    : `${statusLabel(report.status)} · version ${report.version}${report.type === 'advisor' && report.status === 'draft' ? ' · not yet reviewed' : ''}`
  const rows: Array<[string, string]> = [
    ['Prepared for', recipientLabel(report.recipient)],
    ['Report type', REPORT_TYPES[report.type]],
    ['Report date', formatDate(generatedAt)],
    ['Data basis', basis],
    ['Status', status],
  ]

  return (
    <section
      className={cx('report-cover relative flex aspect-[210/297] w-full flex-col bg-white text-[13px] text-body', className)}
      style={themeStyle(theme, font)}
    >
      <div className="flex items-start justify-between gap-6">
        <BrandLogo branding={branding} size="cover" />
        <StatusPill report={report} />
      </div>

      <div className="mt-[22%]">
        <div className="text-[12px] font-bold tracking-[0.22em] text-(--r-accent-ink) uppercase">Risk report</div>
        <h1 className="mt-3 text-[40px] leading-[1.1] font-bold tracking-[-0.01em] text-(--r-ink)">{branding.companyName}</h1>
        <div className="mt-2 text-[14px] text-body">{companyLine}</div>
        <div className="mt-6 h-[5px] w-20 bg-(--r-secondary)" />
        <p className="mt-6 max-w-[460px] text-[16px] leading-relaxed text-body">
          {report.type === 'advisor'
            ? 'Risks in CHF, recommended measures and insurance proposal, with the review by a licensed advisor.'
            : 'Risks in CHF, recommended measures and insurance proposal. Self-assessment, confirmed by the company.'}
        </p>
      </div>

      <div className="mt-10 bg-(--r-primary) px-7 py-6 text-(--r-on-primary)">
        <dl className="grid grid-cols-[130px_1fr] gap-x-6 gap-y-2.5 text-[13px]">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-[10.5px] font-bold tracking-[0.14em] uppercase opacity-80">{k}</dt>
              <dd className={cx('font-semibold', k === 'Prepared for' && 'text-[16px]')}>{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-auto flex items-end justify-between gap-6 pb-4">
        <div className="text-[12px] leading-relaxed whitespace-pre-line text-body">
          <div className="font-bold text-(--r-ink)">{branding.companyName}</div>
          {branding.address}
        </div>
        {final && report.reportId && (
          <div className="flex items-end gap-3 text-right">
            <div className="text-[10px] leading-snug text-muted">
              Scan to verify
              <div className="num font-semibold text-(--r-ink)">{report.reportId}</div>
              {report.finalizedAt && <div>Final {formatDateTime(report.finalizedAt)}</div>}
            </div>
            <QRCodeSVG value={verifyUrl(report.reportId)} size={76} fgColor={theme.ink} marginSize={0} title={`Verify report ${report.reportId}`} />
          </div>
        )}
      </div>
      <ReportFooterLine branding={branding} report={report} />
    </section>
  )
}
