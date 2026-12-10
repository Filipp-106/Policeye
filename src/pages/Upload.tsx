import { ArrowRight, Check, Eye, FileText, Loader2, Lock, RotateCcw, ShieldCheck, Sparkles, Trash2, Upload as UploadIcon } from 'lucide-react'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, Card, PageHeader, SectionLabel, cx } from '../components/ui'
import { extraction } from '../data'
import { riskModel } from '../config/riskModel'
import { formatNumber, parseSwissNumber } from '../logic/format'
import { needsUserCheck } from '../logic/review'
import { ai, sampleFiles, type ReadingProgress } from '../services/ai'
import { useDemo } from '../state/DemoState'
import type { ExtractedField, UploadedFile } from '../types'

type Stage = 'select' | 'reading' | 'review'

export function Upload() {
  const { state, setUploadedFiles, setExtraction, startGetToKnow } = useDemo()
  const navigate = useNavigate()
  const [stage, setStage] = useState<Stage>(state.extraction ? 'review' : 'select')
  const [files, setFiles] = useState<UploadedFile[]>(state.extraction ? state.uploadedFiles : [])
  const [progress, setProgress] = useState<ReadingProgress | null>(null)

  const analyse = async (chosen: UploadedFile[]) => {
    setFiles(chosen)
    setUploadedFiles(chosen)
    setStage('reading')
    const fields = await ai.readDocuments(chosen, setProgress)
    setExtraction(fields)
    setStage('review')
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        number="01"
        label="Get to know"
        title="Start with the documents you choose."
        subtitle="No system access. Upload an insurance policy, an inventory list or a payroll declaration, and get a first risk check in CHF. Connect your systems later, if and when you want."
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {stage === 'select' && <SelectStage files={files} setFiles={setFiles} onAnalyse={analyse} />}
          {stage === 'reading' && <ReadingStage files={files} progress={progress} />}
          {stage === 'review' && (
            <ReviewStage
              files={files}
              onRestart={() => {
                setStage('select')
                setProgress(null)
              }}
              onRun={() => {
                startGetToKnow()
                navigate('/dashboard')
              }}
              alreadyRun={state.mode !== 'none'}
            />
          )}
        </div>
        <PrivacyPanel />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ select */

function SelectStage({
  files,
  setFiles,
  onAnalyse,
}: {
  files: UploadedFile[]
  setFiles: (f: UploadedFile[]) => void
  onAnalyse: (f: UploadedFile[]) => void
}) {
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const base = import.meta.env.BASE_URL

  const add = (list: FileList | null) => {
    if (!list?.length) return
    // Only names and sizes are kept. File contents are never read or sent anywhere.
    const added = Array.from(list).map((f) => ({ name: f.name, sizeBytes: f.size, isSample: false }))
    setFiles([...files.filter((f) => !added.some((a) => a.name === f.name)), ...added])
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    add(e.dataTransfer.files)
  }

  return (
    <div className="space-y-6">
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        className={cx(
          'flex cursor-pointer flex-col items-center justify-center border-2 border-dashed px-6 py-12 text-center transition-colors',
          dragging ? 'border-accent bg-card' : 'border-sky bg-white hover:border-accent',
        )}
      >
        <span className="mb-3 flex h-12 w-12 items-center justify-center bg-card text-accent">
          <UploadIcon className="h-6 w-6" aria-hidden />
        </span>
        <div className="text-[18px] font-bold text-navy">Drop your documents here</div>
        <div className="mt-1 text-[14px] text-body">or click to choose files · PDF, Excel, CSV or photos</div>
        <div className="mt-3 flex items-center gap-1.5 text-[12px] text-muted">
          <Lock className="h-3.5 w-3.5" /> Files stay in your browser in this prototype
        </div>
        <input ref={inputRef} type="file" multiple className="hidden" accept=".pdf,.csv,.xls,.xlsx,.jpg,.jpeg,.png" onChange={(e) => add(e.target.files)} />
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <SectionLabel className="mb-1">No documents at hand?</SectionLabel>
            <div className="text-[14px] text-body">Use three sample documents of Holzbau Brunner GmbH (fictitious).</div>
          </div>
          <Button variant="secondary" onClick={() => onAnalyse(sampleFiles())}>
            <Sparkles className="h-4 w-4" /> Use sample documents
          </Button>
        </div>
        <ul className="mt-4 divide-y divide-line border-t border-line">
          {extraction.documents.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
              <span className="flex min-w-0 items-center gap-2">
                <FileText className="h-4 w-4 shrink-0 text-accent" />
                <span className="truncate text-navy">{d.title}</span>
              </span>
              <a
                href={`${base}samples/${d.sampleFile}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-accent hover:text-navy"
              >
                <Eye className="h-3.5 w-3.5" /> View PDF
              </a>
            </li>
          ))}
        </ul>
      </Card>

      {files.length > 0 && (
        <Card className="animate-fade-in p-5">
          <SectionLabel className="mb-3">Your documents</SectionLabel>
          <ul className="divide-y divide-line">
            {files.map((f) => (
              <li key={f.name} className="flex items-center justify-between gap-3 py-2 text-[14px]">
                <span className="flex min-w-0 items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-accent" />
                  <span className="truncate text-navy">{f.name}</span>
                  {f.sizeBytes > 0 && <span className="text-[12px] text-muted">{formatNumber(f.sizeBytes / 1024)} KB</span>}
                </span>
                <button onClick={() => setFiles(files.filter((x) => x.name !== f.name))} className="text-muted hover:text-high" aria-label={`Remove ${f.name}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
          <Button size="lg" className="mt-4 w-full" onClick={() => onAnalyse(files)}>
            Analyse {files.length} {files.length === 1 ? 'document' : 'documents'} <ArrowRight className="h-4 w-4" />
          </Button>
        </Card>
      )}
    </div>
  )
}

/* ----------------------------------------------------------------- reading */

function ReadingStage({ files, progress }: { files: UploadedFile[]; progress: ReadingProgress | null }) {
  const steps = extraction.steps
  const current = progress?.step ?? 0
  const share = Math.min(1, current / steps.length)
  return (
    <Card className="p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center bg-navy text-white">
          <Sparkles className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <div className="text-[18px] font-bold text-navy">Policeye AI is reading your documents</div>
          <div className="text-[13px] text-body">
            {files.length} {files.length === 1 ? 'document' : 'documents'} · processed for this analysis only
          </div>
        </div>
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        {files.map((f, i) => (
          <span
            key={f.name}
            className={cx(
              'inline-flex items-center gap-1.5 border px-2.5 py-1 text-[12px] transition-colors',
              Math.floor(share * files.length) > i ? 'border-accent bg-card text-navy' : 'border-line text-body',
            )}
          >
            <FileText className="h-3.5 w-3.5" /> {f.name}
          </span>
        ))}
      </div>
      <ol className="space-y-2.5">
        {steps.map((s, i) => (
          <li key={s} className={cx('flex items-center gap-2.5 text-[15px]', i < current ? 'text-navy' : i === current ? 'font-semibold text-navy' : 'text-muted/60')}>
            {i < current ? (
              <Check className="h-4 w-4 text-accent" />
            ) : i === current ? (
              <Loader2 className="h-4 w-4 animate-spin text-accent" />
            ) : (
              <span className="h-4 w-4" />
            )}
            {s}
          </li>
        ))}
      </ol>
      <div className="mt-6 h-1.5 w-full bg-card">
        <div className="h-1.5 bg-accent transition-all duration-700 ease-out" style={{ width: `${Math.max(4, share * 100)}%` }} />
      </div>
    </Card>
  )
}

/* ------------------------------------------------------------------ review */

function ReviewStage({ files, onRestart, onRun, alreadyRun }: { files: UploadedFile[]; onRestart: () => void; onRun: () => void; alreadyRun: boolean }) {
  const { state } = useDemo()
  const fields = state.extraction ?? []
  const names = files.length ? files.map((f) => f.name) : extraction.documents.map((d) => d.sampleFile)
  const docName = (id: string) => {
    const idx = extraction.documents.findIndex((d) => d.id === id)
    return idx < 0 ? null : names[idx % names.length]
  }
  const groups = [...extraction.documents.map((d) => d.id), 'none']
  const toConfirm = fields.filter((f) => f.needsConfirmation)

  return (
    <div className="animate-fade-in space-y-5">
      <Card tone="blue" className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-3">
          <Check className="h-5 w-5 text-accent" />
          <div>
            <div className="text-[16px] font-bold text-navy">
              {fields.length - toConfirm.length} facts found in {Math.min(names.length, extraction.documents.length)} documents
            </div>
            <div className="text-[13px] text-body">Check them, correct anything that is wrong, then run the risk check.</div>
          </div>
        </div>
        <Button variant="ghost" onClick={onRestart} className="text-[13px]">
          <RotateCcw className="h-3.5 w-3.5" /> Choose other documents
        </Button>
      </Card>

      {groups.map((g) => {
        const list = fields.filter((f) => f.documentId === g)
        if (!list.length) return null
        const doc = extraction.documents.find((d) => d.id === g)
        return (
          <Card key={g} className="p-5">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-accent" />
                <span className="text-[15px] font-bold text-navy">{doc ? docName(g) : 'Please confirm'}</span>
              </div>
              {doc && <span className="text-[12px] text-muted">Read as: {doc.title}</span>}
            </div>
            <div className="divide-y divide-line">
              {list.map((f) => (
                <FieldRow key={f.id} field={f} />
              ))}
            </div>
          </Card>
        )
      })}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-xl text-[12px] text-muted">
          The AI only reads the documents. The CHF figures in the next step come from fixed rules, using the values above.
        </p>
        <Button size="lg" onClick={onRun}>
          {alreadyRun ? 'Update risk check' : 'Run first risk check'} <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

function FieldRow({ field: f }: { field: ExtractedField }) {
  const { updateExtractionField, confirmExtractionField } = useDemo()
  const [draft, setDraft] = useState<string | null>(null)
  const edited = f.value !== f.originalValue
  // Read with low confidence: the user checks and confirms it (or corrects it). Needed before the report can be final.
  const uncertain = needsUserCheck(f)
  const lowConfidence = !f.needsConfirmation && f.confidence < riskModel.checks.extractionConfidenceThreshold
  const display = draft ?? formatForDisplay(f)

  useEffect(() => setDraft(null), [f.value])

  const commit = () => {
    if (draft === null) return
    const value = f.kind === 'chf' || f.kind === 'number' ? String(parseSwissNumber(draft) ?? f.value) : draft.trim() || f.value
    updateExtractionField(f.id, value)
    setDraft(null)
  }

  return (
    <div className={cx('grid gap-3 py-3 md:grid-cols-[180px_220px_1fr] md:items-start', (f.needsConfirmation || uncertain) && 'bg-medium-bg/40 -mx-5 px-5')}>
      <div className="pt-2 text-[13px] font-semibold text-navy">
        {f.label}
        {(f.needsConfirmation || uncertain) && (
          <Badge tone="medium" className="ml-0 mt-1 block w-fit">
            Please confirm
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-2">
        <div className={cx('flex flex-1 items-center border bg-white focus-within:border-accent', edited ? 'border-accent' : 'border-line')}>
          {f.kind === 'chf' && <span className="pl-2.5 text-[13px] text-muted">CHF</span>}
          <input
            value={display}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            aria-label={f.label}
            className="num w-full bg-transparent px-2.5 py-2 text-[14px] text-navy outline-none"
          />
        </div>
        {edited && (
          <button
            onClick={() => updateExtractionField(f.id, f.originalValue)}
            className="text-muted hover:text-accent"
            title="Reset to the value the AI found"
            aria-label="Reset"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div className="min-w-0 text-[12px]">
        {f.needsConfirmation ? (
          <div className="px-0.5 py-1.5 text-body">{f.snippet}</div>
        ) : (
          <div className="border-l-2 border-sky bg-canvas px-2.5 py-1.5 text-body italic">“{f.snippet}”</div>
        )}
        <div className="mt-1 flex flex-wrap gap-x-3 text-muted">
          {f.page && <span>Page {f.page}</span>}
          {f.confidence > 0 && <span className={cx(lowConfidence && 'font-semibold text-medium')}>Confidence {Math.round(f.confidence * 100)}%</span>}
          {edited && <span className="font-semibold text-accent">Edited by you</span>}
          {!edited && lowConfidence && f.confirmed && <span className="font-semibold text-accent">Confirmed by you</span>}
        </div>
        {uncertain && (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="font-semibold text-medium">Please confirm this value – we are not sure we read it correctly.</span>
            <Button variant="secondary" size="sm" onClick={() => confirmExtractionField(f.id)}>
              <Check className="h-3.5 w-3.5" /> Confirm value
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

function formatForDisplay(f: ExtractedField): string {
  if (f.kind === 'chf' || f.kind === 'number') {
    const n = parseSwissNumber(f.value)
    return n === null ? f.value : formatNumber(n)
  }
  return f.value
}

/* ----------------------------------------------------------------- privacy */

function PrivacyPanel() {
  return (
    <aside className="space-y-4">
      <Card tone="navy" className="p-5">
        <ShieldCheck className="mb-3 h-6 w-6 text-sky" aria-hidden />
        <div className="text-[19px] leading-snug font-bold">Only the documents you choose. Processed for this analysis only.</div>
        <ul className="mt-4 space-y-2 text-[13px] text-sky">
          <li className="flex gap-2">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" /> No access to your systems
          </li>
          <li className="flex gap-2">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" /> You see and correct everything the AI reads
          </li>
          <li className="flex gap-2">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Upgrade to connected monitoring any time
          </li>
        </ul>
        <div className="mt-4 border-t border-white/10 pt-3 text-[12px] text-sky">
          <span className="font-semibold text-white">Production setup:</span> processed by an AI hosted in Switzerland, deleted after the analysis unless you
          keep them.
        </div>
        <div className="mt-2 text-[12px] text-sky">
          <span className="font-semibold text-white">Prototype:</span> files never leave your browser.
        </div>
      </Card>
    </aside>
  )
}
