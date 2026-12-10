import { useEffect } from 'react'
import { changeReason, reportContentKey } from '../../logic/reportWorkflow'
import { useDemo } from '../../state/DemoState'
import { useAssessment } from '../../state/useAssessment'

/**
 * Runs on every screen: if the report content changes after it was signed
 * (new data, simulated change, other quote, recipient, regenerated report …),
 * the signatures no longer match and the report goes back to Draft. A final report also gets a new version.
 */
export function ReportWatcher() {
  const { state, invalidateReport } = useDemo()
  const a = useAssessment()
  const signedKey = state.report.contentKey
  const currentKey = a && state.reportGeneratedAt ? reportContentKey(a, state) : null

  useEffect(() => {
    if (signedKey && currentKey !== signedKey) {
      invalidateReport(changeReason(signedKey, currentKey))
    }
  }, [signedKey, currentKey, invalidateReport])

  return null
}
