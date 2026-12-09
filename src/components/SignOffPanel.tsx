import { BadgeCheck, Clock, Sparkles, Undo2 } from 'lucide-react'
import { advisor } from '../data'
import { formatDateTime } from '../logic/format'
import { useDemo } from '../state/DemoState'
import { Button, Card } from './ui'

/**
 * Every recommendation is final only after a licensed advisor signs it off.
 * In the prototype the button simulates the advisor's review.
 */
export function SignOffPanel({ signOffKey, subject, compact }: { signOffKey: string; subject: string; compact?: boolean }) {
  const { state, signOff, revokeSignOff } = useDemo()
  const s = state.signOffs[signOffKey]

  if (s) {
    return (
      <Card tone="blue" className={compact ? 'p-4' : 'p-5'}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-navy text-white">
              <BadgeCheck className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <div className="text-[15px] font-bold text-navy">
                Signed off by {s.advisorName}, {s.advisorTitle}
              </div>
              <div className="text-[13px] text-body">
                {subject} · {formatDateTime(s.at)}
              </div>
            </div>
          </div>
          <Button variant="ghost" onClick={() => revokeSignOff(signOffKey)} className="text-[12px]">
            <Undo2 className="h-3.5 w-3.5" /> Undo
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <Card className={compact ? 'p-4' : 'p-5'}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-card text-accent">
            <Sparkles className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <div className="text-[15px] font-semibold text-navy">Recommended by Policeye AI · pending review by licensed advisor</div>
            <div className="flex items-center gap-1.5 text-[13px] text-body">
              <Clock className="h-3.5 w-3.5" aria-hidden /> {subject}. Not final until an advisor signs it off.
            </div>
          </div>
        </div>
        <Button variant="navy" onClick={() => signOff(signOffKey, { advisorName: advisor.name, advisorTitle: advisor.title })}>
          <BadgeCheck className="h-4 w-4" /> Sign off as advisor
        </Button>
      </div>
      {!compact && (
        <p className="mt-3 border-t border-line pt-3 text-[12px] text-muted">
          Prototype: this button simulates the review. In production, {advisor.name} reviews the recommendation, its inputs and the quotes in the advisor
          workspace before signing.
        </p>
      )}
    </Card>
  )
}
