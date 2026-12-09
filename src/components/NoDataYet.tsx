import { FileUp, Plug } from 'lucide-react'
import { ButtonLink, Card, PageHeader } from './ui'

/** Shown on analysis screens before the client connected systems or uploaded documents. */
export function NoDataYet({ step, label }: { step?: string; label: string }) {
  return (
    <div className="animate-fade-in">
      <PageHeader number={step} label={label} title="No company data yet." subtitle="Start with the documents you choose, or connect your systems for continuous monitoring." />
      <Card tone="blue" className="flex flex-wrap gap-3 p-6">
        <ButtonLink to="/upload">
          <FileUp className="h-4 w-4" /> Get to know: upload documents
        </ButtonLink>
        <ButtonLink to="/connect" variant="secondary">
          <Plug className="h-4 w-4" /> Connect your systems
        </ButtonLink>
      </Card>
    </div>
  )
}
