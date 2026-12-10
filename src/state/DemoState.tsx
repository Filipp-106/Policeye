import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { alerts as alertData } from '../data'
import { POLICEYE_DEFAULT_BRANDING } from '../data/brandingPresets'
import { planIncludes } from '../logic/earnings'
import { backToDraft, createInitialWorkflow } from '../logic/reportWorkflow'
import type { Branding, DemoState, ExtractedField, LineId, RecipientId, ReportType, SignOff, Signature, SourceId, UploadedFile } from '../types'

/** Past alerts count as already seen once systems are connected; only new ones get a badge. */
const BASELINE_ALERT_IDS = alertData.baseline.map((a) => a.id)

/**
 * Demo state: everything the presenter changes while clicking through the prototype.
 * It is kept in React state and saved to localStorage, so a page refresh keeps the demo where it was.
 * "Reset all data" in the demo menu clears it.
 */

const STORAGE_KEY = 'policeye-demo-state'
/** Report branding has its own key, so a large logo can never stop the demo state from being saved. */
const BRANDING_KEY = 'policeye-report-branding'
/** Bump when the shape of DemoState changes, so old saved states are ignored. */
const STATE_VERSION = 1

export function createInitialState(): DemoState {
  return {
    version: STATE_VERSION,
    mode: 'none',
    connected: { bexio: false, payroll: false, m365: false, policies: false },
    uploadedFiles: [],
    extraction: null,
    changeSimulated: false,
    changeSimulatedAt: null,
    signOffs: {},
    selectedQuotes: {},
    currentPlan: 'none',
    reportGeneratedAt: null,
    lastRiskId: null,
    seenAlertIds: [],
    placements: {},
    report: createInitialWorkflow(),
  }
}

function loadState(): DemoState {
  const initial = createInitialState()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return initial
    const parsed = JSON.parse(raw) as Partial<DemoState>
    if (!parsed || parsed.version !== STATE_VERSION) return initial
    return {
      ...initial,
      ...parsed,
      connected: { ...initial.connected, ...parsed.connected },
      report: { ...initial.report, ...parsed.report },
    }
  } catch {
    return initial
  }
}

function loadBranding(): Branding {
  try {
    const raw = window.localStorage.getItem(BRANDING_KEY)
    if (!raw) return POLICEYE_DEFAULT_BRANDING
    return { ...POLICEYE_DEFAULT_BRANDING, ...(JSON.parse(raw) as Partial<Branding>) }
  } catch {
    return POLICEYE_DEFAULT_BRANDING
  }
}

/** Returns false if the browser could not store the branding (e.g. logo too large for the storage quota). */
function saveBranding(branding: Branding): boolean {
  try {
    window.localStorage.setItem(BRANDING_KEY, JSON.stringify(branding))
    return true
  } catch {
    return false
  }
}

function saveState(state: DemoState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage can be unavailable (private mode, full quota). The demo still works without it.
  }
}

interface DemoActions {
  connectSource: (id: SourceId) => void
  setUploadedFiles: (files: UploadedFile[]) => void
  setExtraction: (fields: ExtractedField[]) => void
  updateExtractionField: (id: string, value: string) => void
  /** The user confirms a value the AI read with low confidence. */
  confirmExtractionField: (id: string) => void
  /** Finish the "Get to know" flow: documents only. */
  startGetToKnow: () => void
  /** Finish the connect flow: all systems connected. */
  startConnected: () => void
  simulateChange: () => void
  signOff: (key: string, advisor: Omit<SignOff, 'at'>) => void
  revokeSignOff: (key: string) => void
  selectQuote: (line: LineId, quoteId: string) => void
  setPlan: (planId: string) => void
  generateReport: () => void
  setLastRisk: (riskId: string) => void
  markAlertsSeen: (alertIds: string[]) => void
  /** Demo fallback: everything connected, sample documents uploaded. */
  jumpToConnected: (files: UploadedFile[], extraction: ExtractedField[]) => void
  /** Clears the demo, including the report branding. */
  reset: () => void

  /* Branded report, report types and advisor review */
  setBranding: (patch: Partial<Branding>) => void
  resetBranding: () => void
  setRecipient: (recipient: RecipientId) => void
  /** Advisor review: also signs off every recommendation and quote still pending in the app. */
  reviewReport: (signature: Signature, contentKey: string, signOffKeys: string[], advisorTitle: string) => void
  /** Company signature. Self-assessments pass the report content key (advisor reports stored it at the review). */
  signReport: (signature: Signature, contentKey?: string) => void
  finalizeReport: (reportId: string, finalizedAt: string, fingerprint: string | null, qaSampled: boolean | null) => void
  setReportType: (type: ReportType) => void
  /** Placement through Policeye: selects the quote and asks a licensed advisor to review it. */
  requestPlacement: (line: LineId, quoteId: string, insurer: string) => void
  /** Data changed after signing: back to Draft. */
  invalidateReport: (reason: string) => void
}

interface DemoContextValue extends DemoActions {
  state: DemoState
  branding: Branding
  /** True if the last branding change could not be saved in this browser. */
  brandingSaveFailed: boolean
}

const DemoContext = createContext<DemoContextValue | null>(null)

export function DemoStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(loadState)
  const [branding, setBrandingState] = useState<Branding>(loadBranding)
  const [brandingSaveFailed, setBrandingSaveFailed] = useState(false)

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    setBrandingSaveFailed(!saveBranding(branding))
  }, [branding])

  const update = useCallback((fn: (s: DemoState) => DemoState) => setState(fn), [])

  const actions = useMemo<DemoActions>(
    () => ({
      connectSource: (id) => update((s) => ({ ...s, connected: { ...s.connected, [id]: true } })),
      setUploadedFiles: (files) => update((s) => ({ ...s, uploadedFiles: files })),
      setExtraction: (fields) => update((s) => ({ ...s, extraction: fields })),
      updateExtractionField: (id, value) =>
        update((s) => ({
          ...s,
          extraction: s.extraction?.map((f) => (f.id === id ? { ...f, value } : f)) ?? null,
        })),
      confirmExtractionField: (id) =>
        update((s) => ({
          ...s,
          extraction: s.extraction?.map((f) => (f.id === id ? { ...f, confirmed: true } : f)) ?? null,
        })),
      startGetToKnow: () =>
        update((s) => ({
          ...s,
          mode: s.mode === 'connected' ? 'connected' : 'getToKnow',
          currentPlan: s.mode === 'connected' ? s.currentPlan : 'getToKnow',
        })),
      startConnected: () =>
        update((s) => ({
          ...s,
          mode: 'connected',
          connected: { bexio: true, payroll: true, m365: true, policies: true },
          currentPlan: s.currentPlan === 'none' || s.currentPlan === 'getToKnow' ? 'monitor' : s.currentPlan,
          seenAlertIds: Array.from(new Set([...s.seenAlertIds, ...BASELINE_ALERT_IDS])),
        })),
      simulateChange: () =>
        update((s) =>
          s.changeSimulated ? s : { ...s, changeSimulated: true, changeSimulatedAt: new Date().toISOString() },
        ),
      signOff: (key, advisor) =>
        update((s) => ({ ...s, signOffs: { ...s.signOffs, [key]: { ...advisor, at: new Date().toISOString() } } })),
      revokeSignOff: (key) =>
        update((s) => {
          const next = { ...s.signOffs }
          delete next[key]
          // Linked to the report: an advisor sign-off withdrawn in the app also withdraws the report review.
          return { ...s, signOffs: next, report: backToDraft(s.report, 'An advisor sign-off was withdrawn in the app.') }
        }),
      selectQuote: (line, quoteId) =>
        update((s) => {
          // Choosing another quote cancels a placement requested for a different quote on this line
          const placements = { ...s.placements }
          if (placements[line] && placements[line]?.quoteId !== quoteId) delete placements[line]
          return { ...s, selectedQuotes: { ...s.selectedQuotes, [line]: quoteId }, placements }
        }),
      // A plan without advisor-reviewed reports turns an advisor-reviewed report back into a self-assessment
      setPlan: (planId) =>
        update((s) => ({
          ...s,
          currentPlan: planId,
          report: s.report.type === 'advisor' && !planIncludes(planId, 'advisorReviewedReport') ? { ...s.report, type: 'self' } : s.report,
        })),
      generateReport: () => update((s) => ({ ...s, reportGeneratedAt: new Date().toISOString() })),
      setLastRisk: (riskId) => update((s) => (s.lastRiskId === riskId ? s : { ...s, lastRiskId: riskId })),
      markAlertsSeen: (alertIds) =>
        update((s) => {
          const missing = alertIds.filter((id) => !s.seenAlertIds.includes(id))
          return missing.length ? { ...s, seenAlertIds: [...s.seenAlertIds, ...missing] } : s
        }),
      jumpToConnected: (files, extraction) =>
        update(() => ({
          ...createInitialState(),
          mode: 'connected',
          connected: { bexio: true, payroll: true, m365: true, policies: true },
          uploadedFiles: files,
          extraction,
          currentPlan: 'monitor',
          seenAlertIds: BASELINE_ALERT_IDS,
        })),
      reset: () => {
        update(() => createInitialState())
        setBrandingState(POLICEYE_DEFAULT_BRANDING)
      },

      setBranding: (patch) => setBrandingState((b) => ({ ...b, ...patch })),
      resetBranding: () => setBrandingState(POLICEYE_DEFAULT_BRANDING),
      setRecipient: (recipient) => update((s) => ({ ...s, report: { ...s.report, recipient } })),
      reviewReport: (signature, contentKey, signOffKeys, advisorTitle) =>
        update((s) => {
          if (s.report.status !== 'draft' || s.report.type !== 'advisor') return s
          const signOffs = { ...s.signOffs }
          for (const key of signOffKeys) {
            if (!signOffs[key]) signOffs[key] = { advisorName: signature.name, advisorTitle, at: signature.at }
          }
          return {
            ...s,
            signOffs,
            report: { ...s.report, status: 'reviewed', advisor: signature, contentKey, resetReason: null },
          }
        }),
      // Self-assessment: the company signs the draft. Advisor-reviewed: the company signs after the review.
      // contentKey is only needed for self-assessments (advisor reports store it at the review).
      signReport: (signature, contentKey) =>
        update((s) => {
          const ready = s.report.type === 'self' ? s.report.status === 'draft' : s.report.status === 'reviewed'
          if (!ready) return s
          return {
            ...s,
            report: {
              ...s.report,
              status: 'signed',
              management: signature,
              contentKey: s.report.contentKey ?? contentKey ?? null,
              resetReason: null,
            },
          }
        }),
      finalizeReport: (reportId, finalizedAt, fingerprint, qaSampled) =>
        update((s) =>
          s.report.status === 'signed' ? { ...s, report: { ...s.report, status: 'final', reportId, finalizedAt, fingerprint, qaSampled } } : s,
        ),
      setReportType: (type) =>
        update((s) => ({ ...s, report: { ...s.report, type } })),
      requestPlacement: (line, quoteId, insurer) =>
        update((s) => ({
          ...s,
          selectedQuotes: { ...s.selectedQuotes, [line]: quoteId },
          placements: { ...s.placements, [line]: { quoteId, insurer, requestedAt: new Date().toISOString() } },
        })),
      invalidateReport: (reason) => update((s) => ({ ...s, report: backToDraft(s.report, reason) })),
    }),
    [update],
  )

  const value = useMemo(() => ({ state, branding, brandingSaveFailed, ...actions }), [state, branding, brandingSaveFailed, actions])
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo must be used inside <DemoStateProvider>')
  return ctx
}
