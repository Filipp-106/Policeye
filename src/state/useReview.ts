import { useMemo } from 'react'
import {
  advisorReviewIncluded,
  highExposures,
  reviewRequired,
  reviewTriggers,
  unconfirmedFields,
  type HighExposure,
  type ReviewTrigger,
} from '../logic/review'
import type { ExtractedField } from '../types'
import { useDemo } from './DemoState'
import { useAssessment } from './useAssessment'

export interface ReviewInfo {
  /** Insurance placements that need (or got) an advisor review. */
  triggers: ReviewTrigger[]
  /** Risks with a high uncovered exposure (warning + upgrade hint, no review requirement). */
  highExposures: HighExposure[]
  highExposureFor: (riskId: string) => HighExposure | undefined
  /** Low-confidence values the client still has to confirm before the report can be final. */
  unconfirmed: ExtractedField[]
  /** The plan includes advisor-reviewed reports. */
  advisorIncluded: boolean
  /** Does this risk id or quote key need an advisor review? */
  required: (key: string) => boolean
}

/** Advisor review and checks for the current demo state. */
export function useReview(): ReviewInfo {
  const { state } = useDemo()
  const a = useAssessment()
  return useMemo(() => {
    const high = a ? highExposures(a) : []
    return {
      triggers: a ? reviewTriggers(a, state) : [],
      highExposures: high,
      highExposureFor: (riskId: string) => high.find((h) => h.riskId === riskId),
      unconfirmed: unconfirmedFields(a, state),
      advisorIncluded: advisorReviewIncluded(state),
      required: (key: string) => reviewRequired(key, state),
    }
  }, [a, state])
}
