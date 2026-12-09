import { Navigate } from 'react-router-dom'
import { NoDataYet } from '../components/NoDataYet'
import { useDemo } from '../state/DemoState'
import { useAssessment } from '../state/useAssessment'

/** "03 Treat" opens the last viewed risk, or the top-ranked one. */
export function TreatRedirect() {
  const { state } = useDemo()
  const a = useAssessment()
  if (!a || a.risks.length === 0) return <NoDataYet step="03" label="Treat" />
  const target = a.risks.find((r) => r.id === state.lastRiskId) ?? a.risks[0]
  return <Navigate to={`/risks/${target.id}`} replace />
}
