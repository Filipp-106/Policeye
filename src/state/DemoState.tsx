import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { alerts as alertData } from '../data'
import type { DemoState, ExtractedField, LineId, SignOff, SourceId, UploadedFile } from '../types'

/** Past alerts count as already seen once systems are connected; only new ones get a badge. */
const BASELINE_ALERT_IDS = alertData.baseline.map((a) => a.id)

/**
 * Demo state: everything the presenter changes while clicking through the prototype.
 * It is kept in React state and saved to localStorage, so a page refresh keeps the demo where it was.
 * "Reset all data" in the demo menu clears it.
 */

const STORAGE_KEY = 'policeye-demo-state'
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
  }
}

function loadState(): DemoState {
  const initial = createInitialState()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return initial
    const parsed = JSON.parse(raw) as Partial<DemoState>
    if (!parsed || parsed.version !== STATE_VERSION) return initial
    return { ...initial, ...parsed, connected: { ...initial.connected, ...parsed.connected } }
  } catch {
    return initial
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
  reset: () => void
}

interface DemoContextValue extends DemoActions {
  state: DemoState
}

const DemoContext = createContext<DemoContextValue | null>(null)

export function DemoStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(loadState)

  useEffect(() => {
    saveState(state)
  }, [state])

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
          return { ...s, signOffs: next }
        }),
      selectQuote: (line, quoteId) =>
        update((s) => ({ ...s, selectedQuotes: { ...s.selectedQuotes, [line]: quoteId } })),
      setPlan: (planId) => update((s) => ({ ...s, currentPlan: planId })),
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
      reset: () => update(() => createInitialState()),
    }),
    [update],
  )

  const value = useMemo(() => ({ state, ...actions }), [state, actions])
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo must be used inside <DemoStateProvider>')
  return ctx
}
