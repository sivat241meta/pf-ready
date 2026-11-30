import type { ReactNode } from 'react'
import type { Severity, Source } from '../lib/types'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

export const SOURCE_STYLE: Record<Source, { label: string; cls: string; icon: ReactNode }> = {
  on_device: { label: 'On this device', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', icon: <LockIcon /> },
  in_cloud: { label: 'Cloud · no personal data', cls: 'bg-blue-50 text-blue-700 ring-blue-200', icon: <CloudIcon /> },
  code: { label: 'Checked in code', cls: 'bg-zinc-100 text-zinc-700 ring-zinc-200', icon: <GearIcon /> },
  manual: { label: 'Typed by you', cls: 'bg-amber-50 text-amber-800 ring-amber-200', icon: <PenIcon /> },
}

export function SourceBadge({ source, ms }: { source: Source; ms?: number }) {
  const s = SOURCE_STYLE[source]
  return (
    <span className={cx('inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset', s.cls)}>
      <span className="size-3.5">{s.icon}</span>
      {s.label}
      {ms ? <span className="opacity-60">· {(ms / 1000).toFixed(1)}s</span> : null}
    </span>
  )
}

export function StatusPill({ status, children }: { status: Severity | 'missing' | 'na'; children?: ReactNode }) {
  const map = {
    ok: ['bg-emerald-50 text-emerald-700 ring-emerald-200', <CheckIcon key="i" />, 'Match'],
    warn: ['bg-amber-50 text-amber-800 ring-amber-200', <WarnIcon key="i" />, 'Check'],
    block: ['bg-rose-50 text-rose-700 ring-rose-200', <CrossIcon key="i" />, 'Will be rejected'],
    missing: ['bg-zinc-50 text-zinc-500 ring-zinc-200', <DashIcon key="i" />, 'Not compared'],
    na: ['bg-zinc-50 text-zinc-400 ring-zinc-200', <DashIcon key="i" />, 'Not needed'],
  } as const
  const [cls, icon, label] = map[status]
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset', cls)}>
      <span className="size-3">{icon}</span>
      {children ?? label}
    </span>
  )
}

export function Card({ className, children, id }: { className?: string; children: ReactNode; id?: string }) {
  return (
    <div id={id} className={cx('print-plain rounded-2xl bg-white shadow-[0_1px_2px_rgba(24,24,27,.05),0_10px_30px_-14px_rgba(24,24,27,.18)] ring-1 ring-zinc-900/[.07]', className)}>
      {children}
    </div>
  )
}

export function Chip({ icon, tone, children }: { icon?: ReactNode; tone?: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[13px] font-semibold text-zinc-800 ring-1 ring-zinc-200 shadow-[0_1px_0_rgba(24,24,27,.04)]">
      {icon && <span className={cx('flex size-5 items-center justify-center rounded-md p-[3px] text-white', tone)}>{icon}</span>}
      {children}
    </span>
  )
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  disabled,
  className,
  type = 'button',
  arrow,
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'dark' | 'outline' | 'ghost' | 'soft'
  disabled?: boolean
  className?: string
  type?: 'button' | 'submit'
  /** Show an arrow that slides on hover. */
  arrow?: boolean
}) {
  const v = {
    primary: 'btn-primary btn-shine text-white',
    dark: 'btn-dark btn-shine text-white',
    outline: 'bg-white text-emerald-800 ring-[1.5px] ring-inset ring-emerald-600/70 hover:bg-emerald-50 hover:-translate-y-px',
    soft: 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
    ghost: 'text-zinc-600 hover:bg-zinc-100',
  }[variant]
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cx(
        'group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-[10px] px-4 py-2.5 text-sm font-semibold transition duration-200 active:scale-[.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none',
        v,
        className,
      )}
    >
      {children}
      {arrow && (
        <svg viewBox="0 0 24 24" className="size-4 transition-transform duration-200 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      )}
    </button>
  )
}

/** Round "play" mark used inside dark buttons. */
export function PlayDot() {
  return (
    <span className="flex size-6 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25 transition group-hover:bg-white/25">
      <svg viewBox="0 0 24 24" className="ml-0.5 size-3 fill-white" aria-hidden>
        <path d="M7 4v16l13-8z" />
      </svg>
    </span>
  )
}

// ---- Icons (inline, stroke-based, inherit currentColor)
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
export function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  )
}
export function CloudIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 9.5 4.25 4.25 0 0 0 7 18z" />
    </svg>
  )
}
export function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}
export function PenIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" />
    </svg>
  )
}
export function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} strokeWidth={3} className="size-full">
      <path d="m5 12 5 5 9-10" />
    </svg>
  )
}
export function CrossIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} strokeWidth={3} className="size-full">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}
export function WarnIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} strokeWidth={2.5} className="size-full">
      <path d="M12 8v5M12 17h.01" />
      <path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
    </svg>
  )
}
export function DashIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} strokeWidth={3} className="size-full">
      <path d="M6 12h12" />
    </svg>
  )
}
export function UploadIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <path d="M12 16V4M7 9l5-5 5 5" />
      <path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
    </svg>
  )
}
export function ArrowRight() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-4">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}
export function WifiOffIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <path d="M2 2l20 20M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 5.2-2.7M19 12.9a10 10 0 0 0-2.3-1.6M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8A15 15 0 0 0 10.7 5M12 20h.01" />
    </svg>
  )
}

export function LogoMark({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="pfr-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#059669" />
          <stop offset=".5" stopColor="#0d9488" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#pfr-g)" />
      <path d="M32 12 47 18v11c0 10-6.5 18.5-15 22-8.5-3.5-15-12-15-22V18z" fill="#fff" fillOpacity=".18" />
      <path d="m24.5 32 5.5 5.5 10-11" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="48" cy="48" r="6.5" fill="#f59e0b" stroke="#fff" strokeWidth="2.5" />
    </svg>
  )
}

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      <div className="text-left leading-none">
        <div className="display text-[19px] tracking-tight text-zinc-900">
          PF <span className="grad-text">Ready</span>
        </div>
        <div className="mt-1 hidden text-[11px] font-medium text-zinc-500 sm:block">Check before you claim</div>
      </div>
    </div>
  )
}

export function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  )
}
export function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <rect x="6" y="2" width="12" height="20" rx="2.5" />
      <path d="M11 18h2" />
    </svg>
  )
}
export function LaptopIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <rect x="4" y="4" width="16" height="11" rx="1.5" />
      <path d="M2 19h20" />
    </svg>
  )
}
export function IdIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="9" cy="11" r="2" />
      <path d="M6.5 16c.6-1.4 1.5-2 2.5-2s1.9.6 2.5 2M14 10h4M14 13h3" />
    </svg>
  )
}
export function BankIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" />
    </svg>
  )
}
export function CardIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <rect x="2.5" y="5" width="19" height="14" rx="2" />
      <path d="M2.5 10h19M6 15h4" />
    </svg>
  )
}
export function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </svg>
  )
}
export function SparkIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />
    </svg>
  )
}
export function LangIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <path d="M4 5h9M8.5 3v2M6 5c.5 3 2.5 5.5 5.5 7M11 5c-.5 3.5-3 6.5-6.5 8" />
      <path d="m12 21 4.5-10 4.5 10M13.5 17.5h6" />
    </svg>
  )
}
export function PrintIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="7" rx="1" />
    </svg>
  )
}
export function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" {...S} className="size-full">
      <path d="M12 3v13M7 8l5-5 5 5" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
  )
}
