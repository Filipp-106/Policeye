import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** Joins class names, skipping empty values. */
export function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

/* ------------------------------------------------------------------ Brand */

export function Wordmark({ tone = 'light', className }: { tone?: 'light' | 'dark'; className?: string }) {
  // "Polic" + "eye" (the e is shared). On light backgrounds navy + accent, on navy white + light blue - as in the deck.
  return (
    <span className={cx('font-bold tracking-[-0.02em]', className)}>
      <span className={tone === 'light' ? 'text-navy' : 'text-white'}>Polic</span>
      <span className={tone === 'light' ? 'text-accent' : 'text-sky'}>eye</span>
    </span>
  )
}

export function EyeLogo({ className }: { className?: string }) {
  return <img src={`${import.meta.env.BASE_URL}brand/eye-logo-180.png`} alt="" aria-hidden className={className} />
}

/* ------------------------------------------------------------ Typography */

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('label-caps', className)}>{children}</div>
}

/** Page header in the style of the deck: big number, uppercase label, one-sentence headline. */
export function PageHeader({
  number,
  label,
  title,
  subtitle,
  actions,
}: {
  number?: string
  label: string
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-6">
      <div className="max-w-4xl">
        {number && <div className="num mb-3 text-[28px] leading-none font-bold text-navy">{number}</div>}
        <SectionLabel className="mb-2">{label}</SectionLabel>
        <h1 className="text-[30px] leading-[1.15] font-bold tracking-[-0.01em] text-navy md:text-[34px]">{title}</h1>
        {subtitle && <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-body">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  )
}

/* ------------------------------------------------------------- Surfaces */

type CardTone = 'white' | 'blue' | 'navy' | 'canvas'

const cardTones: Record<CardTone, string> = {
  white: 'bg-white border border-line',
  blue: 'bg-card',
  navy: 'bg-navy text-white',
  canvas: 'bg-canvas border border-line',
}

export function Card({
  tone = 'white',
  className,
  children,
  ...rest
}: { tone?: CardTone } & ComponentProps<'div'>) {
  return (
    <div className={cx(cardTones[tone], 'rounded-[2px]', className)} {...rest}>
      {children}
    </div>
  )
}

/** Big number with a short caption - the deck's stat tiles. */
export function StatTile({
  label,
  value,
  caption,
  tone = 'blue',
  className,
  valueClassName,
}: {
  label?: ReactNode
  value: ReactNode
  caption?: ReactNode
  tone?: CardTone
  className?: string
  valueClassName?: string
}) {
  const dark = tone === 'navy'
  return (
    <Card tone={tone} className={cx('p-5', className)}>
      {label && <div className={cx('label-caps mb-3', dark && 'text-sky')}>{label}</div>}
      <div className={cx('num text-[30px] leading-none font-bold', dark ? 'text-white' : 'text-navy', valueClassName)}>
        {value}
      </div>
      {caption && <div className={cx('mt-2 text-[13px] leading-snug', dark ? 'text-sky' : 'text-body')}>{caption}</div>}
    </Card>
  )
}

/* -------------------------------------------------------------- Buttons */

type ButtonVariant = 'primary' | 'secondary' | 'navy' | 'ghost' | 'onNavy'
type ButtonSize = 'sm' | 'md' | 'lg'

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-white hover:bg-navy disabled:bg-sky disabled:text-white',
  secondary: 'bg-white text-navy border border-line hover:border-accent hover:text-accent disabled:text-muted',
  navy: 'bg-navy text-white hover:bg-navy-2 disabled:bg-muted',
  ghost: 'text-accent hover:text-navy disabled:text-muted',
  onNavy: 'bg-white text-navy hover:bg-card disabled:bg-sky',
}

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[13px]',
  md: 'h-10 px-4 text-[14px]',
  lg: 'h-12 px-6 text-[15px]',
}

function buttonClass(variant: ButtonVariant, size: ButtonSize, className?: string) {
  return cx(
    'inline-flex items-center justify-center gap-2 rounded-[2px] font-semibold whitespace-nowrap transition-colors',
    variant === 'ghost' ? 'h-auto px-0' : buttonSizes[size],
    buttonVariants[variant],
    className,
  )
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...rest
}: { variant?: ButtonVariant; size?: ButtonSize } & ComponentProps<'button'>) {
  return <button type={type} className={buttonClass(variant, size, className)} {...rest} />
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className,
  ...rest
}: { variant?: ButtonVariant; size?: ButtonSize } & ComponentProps<typeof Link>) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />
}

/* --------------------------------------------------------------- Badges */

export type BadgeTone = 'neutral' | 'accent' | 'navy' | 'high' | 'medium' | 'low' | 'outline'

const badgeTones: Record<BadgeTone, string> = {
  neutral: 'bg-canvas text-body border border-line',
  accent: 'bg-card text-accent',
  navy: 'bg-navy text-white',
  high: 'bg-high-bg text-high',
  medium: 'bg-medium-bg text-medium',
  low: 'bg-low-bg text-low',
  outline: 'border border-line text-muted',
}

export function Badge({
  tone = 'neutral',
  children,
  className,
  title,
}: {
  tone?: BadgeTone
  children: ReactNode
  className?: string
  title?: string
}) {
  return (
    <span
      title={title}
      className={cx(
        'inline-flex items-center gap-1 rounded-[2px] px-2 py-0.5 text-[11px] font-semibold tracking-[0.04em] whitespace-nowrap uppercase',
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
