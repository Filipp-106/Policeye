import { Check, ImageUp, Palette, RotateCcw, Trash2, TriangleAlert, X } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { createPortal } from 'react-dom'
import { BRUNNER_PRESET, POLICEYE_DEFAULT_BRANDING, REPORT_FONTS, loadGoogleFont } from '../../data/brandingPresets'
import { AA_CONTRAST, normalizeHex } from '../../logic/color'
import { formatNumber } from '../../logic/format'
import { useDemo } from '../../state/DemoState'
import type { Branding, ReportWorkflow } from '../../types'
import { Button, cx } from '../ui'
import { ReportCover } from './ReportCover'
import { lookFor, type ReportLook } from './look'

const COVER_WIDTH = 794 // A4 width at 96 dpi

/** Preview scale: 0.52 next to the form, smaller on phones so the cover fits the screen. */
function previewScale(): number {
  const w = typeof window === 'undefined' ? 1440 : window.innerWidth
  return w >= 768 ? 0.52 : Math.min(0.52, (w - 50) / COVER_WIDTH)
}

export interface CoverInfo {
  report: ReportWorkflow
  generatedAt: string
  companyLine: string
  basis: string
}

/**
 * Report branding: the client's company details, logo, colours, font and footer, with a live preview of the cover.
 * Saved in this browser only (localStorage).
 */
export function BrandingPanel({ look, cover, onClose }: { look: ReportLook; cover: CoverInfo; onClose: () => void }) {
  const { branding, setBranding, resetBranding, brandingSaveFailed } = useDemo()
  const [logoError, setLogoError] = useState<string | null>(null)
  const [scale, setScale] = useState(previewScale)
  const fileRef = useRef<HTMLInputElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    REPORT_FONTS.forEach((f) => loadGoogleFont(f.google))
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current()
    const onResize = () => setScale(previewScale())
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  const preview = lookFor(branding, look.access)
  const preset = same(branding, BRUNNER_PRESET) ? 'brunner' : same(branding, POLICEYE_DEFAULT_BRANDING) ? 'policeye' : 'custom'

  const onLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      setLogoError(null)
      setBranding({ logoDataUrl: await readLogo(file) })
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'The logo could not be read.')
    }
  }

  const field = 'w-full rounded-[2px] border border-line bg-white px-3 text-[14px] text-navy focus:border-accent focus:outline-none'

  // Portal: rendered at the end of <body>, so the panel always covers the whole window
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end bg-navy/30 print:hidden" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="branding-title"
        className="animate-fade-in flex h-full w-full max-w-[980px] flex-col bg-white shadow-[-12px_0_40px_rgba(22,34,63,0.18)]"
      >
        <header className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center bg-card text-accent">
              <Palette className="h-5 w-5" />
            </span>
            <div>
              <h2 id="branding-title" className="text-[18px] font-bold text-navy">
                Report branding
              </h2>
              <div className="text-[12px] text-muted">
                Your corporate design on the risk report only. The app keeps the Policeye design.
                {look.access.viaDemo && ` Unlocked in demo mode · included in ${look.access.includedIn}.`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={onClose}>
              <Check className="h-4 w-4" /> Done
            </Button>
            <button onClick={onClose} aria-label="Close" className="p-1 text-muted hover:text-navy">
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] overflow-y-auto md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="space-y-6 px-6 py-5">
            <div>
              <div className="label-caps mb-2">Presets</div>
              <div className="flex flex-wrap gap-2">
                <Button variant={preset === 'brunner' ? 'navy' : 'secondary'} size="sm" onClick={() => setBranding(BRUNNER_PRESET)}>
                  {preset === 'brunner' && <Check className="h-3.5 w-3.5" />} Holzbau Brunner preset
                </Button>
                <Button variant={preset === 'policeye' ? 'navy' : 'secondary'} size="sm" onClick={resetBranding}>
                  {preset === 'policeye' ? <Check className="h-3.5 w-3.5" /> : <RotateCcw className="h-3.5 w-3.5" />} Reset to Policeye default
                </Button>
              </div>
            </div>

            <fieldset className="space-y-3">
              <legend className="label-caps mb-2">Company</legend>
              <label className="block">
                <span className="mb-1 block text-[12px] font-semibold text-navy">Company name</span>
                <input className={cx(field, 'h-10')} value={branding.companyName} onChange={(e) => setBranding({ companyName: e.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block text-[12px] font-semibold text-navy">Address</span>
                <textarea className={cx(field, 'py-2')} rows={2} value={branding.address} onChange={(e) => setBranding({ address: e.target.value })} />
              </label>
            </fieldset>

            <fieldset>
              <legend className="label-caps mb-2">Logo</legend>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-16 w-48 items-center justify-center border border-line bg-canvas p-2">
                  {branding.logoDataUrl ? (
                    <img src={branding.logoDataUrl} alt="Your logo" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="text-[12px] text-muted">No logo: Policeye wordmark</span>
                  )}
                </div>
                <input ref={fileRef} type="file" accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml" className="sr-only" onChange={onLogo} />
                <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                  <ImageUp className="h-3.5 w-3.5" /> Upload logo
                </Button>
                {branding.logoDataUrl && (
                  <Button variant="ghost" size="sm" onClick={() => setBranding({ logoDataUrl: null })} className="text-[13px]">
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </Button>
                )}
              </div>
              <p className="mt-1.5 text-[12px] text-muted">PNG, JPG or SVG. Stored in this browser only.</p>
              {logoError && <p className="mt-1 text-[12px] font-semibold text-high">{logoError}</p>}
            </fieldset>

            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="label-caps mb-2">Brand colours</legend>
              <ColorField
                label="Primary colour"
                value={branding.primaryColor}
                onChange={(v) => setBranding({ primaryColor: v })}
                contrast={preview.theme.primaryContrast}
                textColor={preview.theme.ink}
              />
              <ColorField
                label="Secondary colour"
                value={branding.secondaryColor}
                onChange={(v) => setBranding({ secondaryColor: v })}
                contrast={preview.theme.secondaryContrast}
                textColor={preview.theme.accentInk}
              />
            </fieldset>

            <fieldset>
              <legend className="label-caps mb-2">Font</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Report font">
                {REPORT_FONTS.map((f) => {
                  const active = branding.font === f.id
                  return (
                    <button
                      key={f.id}
                      role="radio"
                      aria-checked={active}
                      onClick={() => setBranding({ font: f.id })}
                      className={cx(
                        'rounded-[2px] border px-3 py-2 text-left transition-colors',
                        active ? 'border-accent bg-card ring-1 ring-accent' : 'border-line bg-white hover:border-accent',
                      )}
                    >
                      <span className="block text-[20px] leading-tight text-navy" style={{ fontFamily: f.family }}>
                        Aa 12'500
                      </span>
                      <span className="text-[12px] text-body">{f.label}</span>
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <label className="block">
              <span className="label-caps mb-2 block">Footer text (optional)</span>
              <input
                className={cx(field, 'h-10')}
                value={branding.footerText}
                placeholder="e.g. Registered office: Winterthur · UID CHE-123.456.789"
                onChange={(e) => setBranding({ footerText: e.target.value })}
              />
            </label>

            {brandingSaveFailed && (
              <p className="flex items-start gap-2 bg-medium-bg p-3 text-[12px] text-medium">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                This browser could not save the branding (storage full or blocked). It is used until you reload the page. A smaller logo usually helps.
              </p>
            )}
          </div>

          <div className="border-t border-line bg-canvas px-6 py-5 md:border-t-0 md:border-l">
            <div className="label-caps mb-2">Live preview · cover</div>
            <div
              className="overflow-hidden border border-line bg-white shadow-[0_6px_20px_rgba(22,34,63,0.10)]"
              style={{ width: COVER_WIDTH * scale, height: COVER_WIDTH * scale * (297 / 210) }}
            >
              <div style={{ width: COVER_WIDTH, transform: `scale(${scale})`, transformOrigin: 'top left' }} className="px-[60px] pt-[53px]">
                <ReportCover look={preview} {...cover} />
              </div>
            </div>
            <p className="mt-2 max-w-[400px] text-[12px] text-muted">The report behind this panel updates as you type.</p>
          </div>
        </div>
      </aside>
    </div>,
    document.body,
  )
}

function ColorField({
  label,
  value,
  onChange,
  contrast,
  textColor,
}: {
  label: string
  value: string
  onChange: (hex: string) => void
  contrast: number
  textColor: string
}) {
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])
  const ok = contrast >= AA_CONTRAST
  return (
    <div>
      <span className="mb-1 block text-[12px] font-semibold text-navy">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={normalizeHex(value) ?? '#000000'}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          aria-label={`${label} picker`}
          className="h-10 w-12 cursor-pointer rounded-[2px] border border-line bg-white p-1"
        />
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            const hex = normalizeHex(e.target.value)
            if (hex) onChange(hex)
          }}
          onBlur={() => setText(value)}
          aria-label={`${label} hex code`}
          className="num h-10 w-28 rounded-[2px] border border-line px-3 text-[14px] text-navy uppercase focus:border-accent focus:outline-none"
          maxLength={7}
        />
      </div>
      <p className={cx('mt-1.5 text-[12px] leading-snug', ok ? 'text-muted' : 'text-medium')}>
        {ok ? (
          <>Contrast on white {formatNumber(contrast, 1)}:1 · readable as text</>
        ) : (
          <>
            Too light for text ({formatNumber(contrast, 1)}:1, needs {AA_CONTRAST}:1). Used for lines and fills; text uses{' '}
            <span className="inline-block h-2.5 w-2.5 align-middle" style={{ background: textColor }} /> <span className="num font-semibold">{textColor}</span>.
          </>
        )}
      </p>
    </div>
  )
}

function same(a: Branding, b: Branding): boolean {
  return (Object.keys(b) as Array<keyof Branding>).every((k) => a[k] === b[k])
}

/** Reads a logo as data URL. PNG/JPG are scaled down so they fit comfortably in localStorage. */
async function readLogo(file: File): Promise<string> {
  const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)
  const isRaster = /^image\/(png|jpeg)$/.test(file.type) || /\.(png|jpe?g)$/i.test(file.name)
  if (!isSvg && !isRaster) throw new Error('Please choose a PNG, JPG or SVG file.')
  if (isSvg) {
    if (file.size > 300 * 1024) throw new Error('This SVG is larger than 300 KB. Please choose a simpler file.')
    const text = await file.text()
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`
  }
  if (file.size > 8 * 1024 * 1024) throw new Error('This image is larger than 8 MB. Please choose a smaller file.')
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image()
      i.onload = () => resolve(i)
      i.onerror = () => reject(new Error('The image could not be read.'))
      i.src = url
    })
    const scale = Math.min(1, 900 / img.naturalWidth, 300 / img.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
    return file.type === 'image/jpeg' ? canvas.toDataURL('image/jpeg', 0.9) : canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}
