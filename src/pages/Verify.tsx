import { ArrowLeft, CircleAlert, CircleHelp, ShieldCheck } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ButtonLink, Card, EyeLogo, Wordmark, cx } from '../components/ui'
import { recipientLabel } from '../data/brandingPresets'
import { formatDateTime } from '../logic/format'
import { REPORT_TYPES, SELF_ASSESSMENT_NOTE, fingerprintPayload, sha256Hex, shortFingerprint } from '../logic/reportWorkflow'
import { useDemo } from '../state/DemoState'

/**
 * Public verification page the QR code on a final report links to: #/verify/PE-2026-0142.
 * Simulated: reads the report record from this browser's localStorage and recalculates the fingerprint.
 */
export function Verify() {
  const { reportId = '' } = useParams()
  const { state, branding } = useDemo()
  const r = state.report
  const known = !!r.reportId && r.reportId === reportId
  const isFinal = known && r.status === 'final'
  const [check, setCheck] = useState<'pending' | 'match' | 'mismatch' | 'unavailable'>('pending')

  useEffect(() => {
    if (!isFinal || !r.reportId || !r.finalizedAt || !r.fingerprint) return
    let cancelled = false
    sha256Hex(fingerprintPayload(r, r.reportId, r.finalizedAt))
      .then((hex) => !cancelled && setCheck(hex === r.fingerprint ? 'match' : 'mismatch'))
      .catch(() => !cancelled && setCheck('unavailable'))
    return () => {
      cancelled = true
    }
  }, [isFinal, r])

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[860px] items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <EyeLogo className="h-8 w-8" />
            <Wordmark className="text-[20px]" />
          </Link>
          <span className="label-caps">Report verification</span>
        </div>
      </header>

      <main className="mx-auto max-w-[860px] px-6 py-10">
        {isFinal && r.management && (r.type === 'self' || r.advisor) ? (
          <Card className="animate-fade-in overflow-hidden">
            <div className="flex items-start gap-4 bg-low-bg px-6 py-5">
              <ShieldCheck className="mt-0.5 h-8 w-8 shrink-0 text-low" />
              <div>
                <h1 className="text-[24px] leading-tight font-bold text-navy">Report {r.reportId} is authentic</h1>
                <p className="mt-1 text-[14px] text-body">
                  {r.type === 'self'
                    ? `Version ${r.version} of the self-assessment report for ${branding.companyName} was signed by the company and has not changed since. It was not reviewed by a Policeye advisor.`
                    : `Version ${r.version} of the risk report for ${branding.companyName} was reviewed by a licensed advisor, signed by the company and has not changed since.`}
                </p>
              </div>
            </div>
            <dl className="divide-y divide-line px-6 text-[14px]">
              <Row label="Report">
                {r.reportId} · version {r.version} · final since {r.finalizedAt ? formatDateTime(r.finalizedAt) : '–'}
              </Row>
              <Row label="Report type">{REPORT_TYPES[r.type]}</Row>
              <Row label="Company">{branding.companyName}</Row>
              <Row label="Prepared for">{recipientLabel(r.recipient)}</Row>
              <Row label="Reviewed by">
                {r.advisor ? (
                  <>
                    <b className="text-navy">{r.advisor.name}</b>, {r.advisor.role}
                    <div className="text-[13px] text-muted">
                      {r.advisor.registerNumber} · {formatDateTime(r.advisor.at)}
                    </div>
                  </>
                ) : (
                  <span>{SELF_ASSESSMENT_NOTE}</span>
                )}
              </Row>
              <Row label="Signed by">
                <b className="text-navy">{r.management.name}</b>, {r.management.role}, {branding.companyName}
                <div className="text-[13px] text-muted">{formatDateTime(r.management.at)}</div>
              </Row>
              <Row label="Fingerprint">
                <span className="num font-semibold text-navy">{shortFingerprint(r.fingerprint)}</span>
                <div className="num mt-0.5 text-[11px] break-all text-muted">SHA-256 {r.fingerprint}</div>
                <div className={cx('mt-1 text-[13px] font-semibold', check === 'match' ? 'text-low' : check === 'mismatch' ? 'text-high' : 'text-muted')}>
                  {check === 'match'
                    ? 'Recalculated from the stored report: matches.'
                    : check === 'mismatch'
                      ? 'Recalculated fingerprint does not match.'
                      : check === 'unavailable'
                        ? 'Fingerprint check needs https or localhost.'
                        : 'Checking…'}
                </div>
              </Row>
            </dl>
          </Card>
        ) : known && r.withdrawn ? (
          <StatusCard
            tone="warn"
            icon={<CircleAlert className="h-8 w-8 shrink-0 text-medium" />}
            title={`Version ${r.withdrawn.version} of report ${reportId} is no longer valid`}
          >
            It was issued on {formatDateTime(r.withdrawn.finalizedAt)} and withdrawn on {formatDateTime(r.withdrawn.withdrawnAt)} because the report data changed.
            Version {r.version} is a draft and has not been reviewed yet.
          </StatusCard>
        ) : (
          <StatusCard tone="neutral" icon={<CircleHelp className="h-8 w-8 shrink-0 text-muted" />} title={`No final report ${reportId} found`}>
            This prototype verifies reports from the browser that created them. Open this link on the same computer, after the report has been issued as final.
          </StatusCard>
        )}

        <p className="mt-5 text-[12px] leading-relaxed text-muted">
          Prototype: verification is simulated and reads this browser’s storage. In production, Policeye hosts the verification service and the advisor and the
          company sign with a qualified electronic signature (QES) through a Swiss provider.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink to="/report" variant="secondary">
            <ArrowLeft className="h-4 w-4" /> Back to the report
          </ButtonLink>
        </div>
      </main>
    </div>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[150px_1fr] sm:gap-6">
      <dt className="text-[12px] font-semibold tracking-[0.08em] text-muted uppercase">{label}</dt>
      <dd className="text-body">{children}</dd>
    </div>
  )
}

function StatusCard({ tone, icon, title, children }: { tone: 'warn' | 'neutral'; icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <Card className={cx('animate-fade-in flex items-start gap-4 px-6 py-5', tone === 'warn' && 'border-medium/40 bg-medium-bg')}>
      {icon}
      <div>
        <h1 className="text-[22px] leading-tight font-bold text-navy">{title}</h1>
        <p className="mt-1 text-[14px] text-body">{children}</p>
      </div>
    </Card>
  )
}
