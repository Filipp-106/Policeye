import { Eraser, PenLine, Type, X } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { SIGNATURE_FONT, loadGoogleFont } from '../../data/brandingPresets'
import { advisor, company } from '../../data'
import type { Signature } from '../../types'
import { Button, cx } from '../ui'

const INK = '#1B2A55'
const CANVAS_W = 520
const CANVAS_H = 150

export type SignerKind = 'advisor' | 'management'

const COPY: Record<SignerKind, { title: string; statement: string }> = {
  advisor: {
    title: 'Advisor review',
    statement: 'I confirm that I reviewed the analysis and the recommendations in this report as a human advisor.',
  },
  management: {
    title: 'Management confirmation',
    statement: 'I confirm that the data the company provided for this report is complete and accurate.',
  },
}

export const SIGNER_STATEMENT = (kind: SignerKind) => COPY[kind].statement

/** Crops the signature to the ink, so it fills the signature line in the report. */
function trimmed(canvas: HTMLCanvasElement): string {
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas.toDataURL('image/png')
  const { width: w, height: h } = canvas
  const px = ctx.getImageData(0, 0, w, h).data
  let minX = w
  let minY = h
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] > 0) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return canvas.toDataURL('image/png')
  const pad = Math.round(h * 0.04)
  const out = document.createElement('canvas')
  out.width = maxX - minX + 1 + pad * 2
  out.height = maxY - minY + 1 + pad * 2
  out.getContext('2d')?.drawImage(canvas, minX, minY, maxX - minX + 1, maxY - minY + 1, pad, pad, maxX - minX + 1, maxY - minY + 1)
  return out.toDataURL('image/png')
}

/**
 * Simulated signing: the signer types their name and draws a signature or uses a typed one.
 * Stores name, timestamp and the signature image. In production: qualified electronic signature (QES).
 */
export function SignatureModal({ kind, onCancel, onSign }: { kind: SignerKind; onCancel: () => void; onSign: (s: Signature) => void }) {
  const [name, setName] = useState(kind === 'advisor' ? advisor.name : company.owner)
  const [role, setRole] = useState(kind === 'advisor' ? advisor.reportTitle : 'Managing Director')
  const [registerNumber, setRegisterNumber] = useState(advisor.registerNumber)
  const [method, setMethod] = useState<Signature['method']>('typed')
  const [confirmed, setConfirmed] = useState(false)
  const [hasInk, setHasInk] = useState(false)
  const [busy, setBusy] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const cancelRef = useRef(onCancel)
  cancelRef.current = onCancel

  useEffect(() => {
    loadGoogleFont(SIGNATURE_FONT.google)
    nameRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && cancelRef.current()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Sharp lines on high-resolution screens
  useEffect(() => {
    if (method !== 'drawn') return
    const c = canvasRef.current
    if (!c) return
    const dpr = window.devicePixelRatio || 1
    c.width = CANVAS_W * dpr
    c.height = CANVAS_H * dpr
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = INK
    setHasInk(false)
  }, [method])

  const point = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * CANVAS_W, y: ((e.clientY - r.top) / r.height) * CANVAS_H }
  }
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    const ctx = e.currentTarget.getContext('2d')
    if (!ctx) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drawing.current = true
    const p = point(e)
    ctx.beginPath()
    ctx.moveTo(p.x, p.y)
    ctx.lineTo(p.x + 0.1, p.y + 0.1)
    ctx.stroke()
    setHasInk(true)
  }
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const ctx = e.currentTarget.getContext('2d')
    if (!ctx) return
    const p = point(e)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
  }
  const up = () => {
    drawing.current = false
  }
  const clear = () => {
    const c = canvasRef.current
    c?.getContext('2d')?.clearRect(0, 0, CANVAS_W, CANVAS_H)
    setHasInk(false)
  }

  const typedImage = async (): Promise<string> => {
    const font = `500 88px ${SIGNATURE_FONT.family}`
    try {
      await document.fonts.load(font, name)
    } catch {
      // Falls back to the next cursive font
    }
    const c = document.createElement('canvas')
    c.width = CANVAS_W * 2
    c.height = CANVAS_H * 2
    const ctx = c.getContext('2d')
    if (!ctx) return ''
    ctx.fillStyle = INK
    ctx.font = font
    ctx.textBaseline = 'middle'
    ctx.fillText(name.trim(), 24, c.height / 2, c.width - 48)
    return trimmed(c)
  }

  const canSign = name.trim().length > 1 && role.trim().length > 1 && confirmed && (method === 'typed' || hasInk) && !busy

  const sign = async () => {
    if (!canSign) return
    setBusy(true)
    const imageDataUrl = method === 'drawn' ? (canvasRef.current ? trimmed(canvasRef.current) : '') : await typedImage()
    onSign({
      name: name.trim(),
      role: role.trim(),
      ...(kind === 'advisor' ? { registerNumber: registerNumber.trim() } : {}),
      at: new Date().toISOString(),
      method,
      imageDataUrl,
    })
  }

  const input = 'h-10 w-full rounded-[2px] border border-line bg-white px-3 text-[14px] text-navy focus:border-accent focus:outline-none'

  // Portal: rendered at the end of <body>, so the window always covers the whole screen
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 p-4 print:hidden" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div role="dialog" aria-modal="true" aria-labelledby="sign-title" className="animate-fade-in max-h-[92vh] w-full max-w-[600px] overflow-y-auto bg-white shadow-[0_16px_48px_rgba(22,34,63,0.25)]">
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <div className="label-caps">Sign the risk report</div>
            <h2 id="sign-title" className="mt-1 text-[20px] font-bold text-navy">
              {COPY[kind].title}
            </h2>
          </div>
          <button onClick={onCancel} aria-label="Close" className="p-1 text-muted hover:text-navy">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[12px] font-semibold text-navy">Full name</span>
              <input ref={nameRef} className={input} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-semibold text-navy">{kind === 'advisor' ? 'Licence' : 'Role'}</span>
              {kind === 'advisor' ? (
                <input className={cx(input, 'bg-canvas text-body')} value={role} readOnly />
              ) : (
                <>
                  <input className={input} value={role} onChange={(e) => setRole(e.target.value)} list="officer-roles" />
                  <datalist id="officer-roles">
                    <option value="Managing Director" />
                    <option value="Chair of the board" />
                    <option value="Chief Financial Officer" />
                  </datalist>
                </>
              )}
            </label>
            {kind === 'advisor' && (
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[12px] font-semibold text-navy">Register number</span>
                <input className={input} value={registerNumber} onChange={(e) => setRegisterNumber(e.target.value)} />
              </label>
            )}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12px] font-semibold text-navy">Signature</span>
              <div className="flex rounded-[2px] border border-line p-0.5" role="tablist" aria-label="Signature method">
                {(
                  [
                    ['typed', 'Type', Type],
                    ['drawn', 'Draw', PenLine],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    role="tab"
                    aria-selected={method === id}
                    onClick={() => setMethod(id)}
                    className={cx(
                      'inline-flex items-center gap-1.5 rounded-[2px] px-3 py-1 text-[12px] font-semibold',
                      method === id ? 'bg-navy text-white' : 'text-body hover:text-navy',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </button>
                ))}
              </div>
            </div>
            {method === 'drawn' ? (
              <div className="relative">
                <canvas
                  ref={canvasRef}
                  onPointerDown={down}
                  onPointerMove={move}
                  onPointerUp={up}
                  onPointerLeave={up}
                  className="block aspect-[520/150] w-full touch-none cursor-crosshair border border-dashed border-sky bg-canvas"
                  aria-label="Draw your signature here"
                />
                {!hasInk && (
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[13px] text-muted">
                    Draw your signature with the mouse or your finger
                  </span>
                )}
                <button onClick={clear} className="absolute right-2 bottom-2 inline-flex items-center gap-1 text-[12px] text-accent hover:text-navy">
                  <Eraser className="h-3.5 w-3.5" /> Clear
                </button>
              </div>
            ) : (
              <div
                className="flex aspect-[520/150] w-full items-center overflow-hidden border border-dashed border-sky bg-canvas px-6 text-[44px]"
                style={{ fontFamily: SIGNATURE_FONT.family, color: INK }}
              >
                {name.trim() || <span className="text-[14px] text-muted" style={{ fontFamily: 'inherit' }}>Type your name above</span>}
              </div>
            )}
          </div>

          <label className="flex items-start gap-3 bg-card p-3 text-[13px] text-navy">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#3F72B5]" />
            <span>{COPY[kind].statement}</span>
          </label>

          <p className="text-[12px] text-muted">
            Prototype: this signature is simulated and stored in this browser with your name and the time. In production, signers use a qualified electronic
            signature (QES) from a Swiss provider.
          </p>
        </div>

        <div className="flex justify-end gap-3 border-t border-line px-6 py-4">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="navy" onClick={sign} disabled={!canSign}>
            <PenLine className="h-4 w-4" /> Sign
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
