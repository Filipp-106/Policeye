import { useMemo } from 'react'
import { advisorReviewAccess, reviewRequired, reviewThreshold, reviewTriggers, type AdvisorReviewAccess, type ReviewThreshold, type ReviewTrigger } from '../logic/review'
import { useDemo } from './DemoState'
import { useAssessment } from './useAssessment'

export interface ReviewInfo {
  /** Reasons why the report needs an advisor review (empty = standard case). */
  triggers: ReviewTrigger[]
  threshold: ReviewThreshold | null
  access: AdvisorReviewAccess
  /** Does this risk id or quote key need an advisor review? */
  required: (key: string) => boolean
}

/** Risk-based advisor review for the current demo state. */
export function useReview(): ReviewInfo {
  const { state } = useDemo()
  const a = useAssessment()
  return useMemo(() => {
    const triggers = a ? reviewTriggers(a, state) : []
    const flagged = new Set(triggers.flatMap((t) => (t.riskId ? [t.riskId] : [])))
    return {
      triggers,
      threshold: a ? reviewThreshold(a) : null,
      access: advisorReviewAccess(state),
      required: (key: string) => reviewRequired(key, state, flagged),
    }
  }, [a, state])
}
