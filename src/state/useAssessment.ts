import { useMemo } from 'react'
import { assess } from '../logic/engine'
import type { Assessment } from '../logic/types'
import { useDemo } from './DemoState'

/** The current risk assessment, recalculated whenever the relevant demo state changes. */
export function useAssessment(): Assessment | null {
  const { state } = useDemo()
  const { mode, extraction, uploadedFiles, changeSimulated, selectedQuotes } = state
  return useMemo(
    () => assess({ ...state, mode, extraction, uploadedFiles, changeSimulated, selectedQuotes }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, extraction, uploadedFiles, changeSimulated, selectedQuotes],
  )
}
