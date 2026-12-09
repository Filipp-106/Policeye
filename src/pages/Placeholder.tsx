import { Card, PageHeader } from '../components/ui'

/** Temporary screen until its milestone is built. */
export function Placeholder({ number, label, title, milestone }: { number?: string; label: string; title: string; milestone: number }) {
  return (
    <div>
      <PageHeader number={number} label={label} title={title} />
      <Card tone="blue" className="p-8 text-[15px]">
        This screen is built in milestone {milestone}.
      </Card>
    </div>
  )
}
