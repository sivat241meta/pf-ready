import type { ReactNode } from 'react'
import type { Severity, Source } from '../lib/types'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

const SOURCE_STYLE: Record<Source, { label: string; cls: string; icon: ReactNode }> = {
  on_device: { label: 'On this laptop', cls: 'bg-indigo-50 text-indigo-700 ring-indigo-200', icon: <LockIcon /> },
  in_cloud: { label: 'Cloud · no personal data', cls: 'bg-sky-50 text-sky-700 ring-sky-200', icon: <CloudIcon /> },
  code: { label: 'Checked in code', cls: 'bg-slate-100 text-slate-700 ring-slate-200', icon: <GearIcon /> },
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
    missing: ['bg-slate-50 text-slate-500 ring-slate-200', <DashIcon key="i" />, 'Not compared'],
    na: ['bg-slate-50 text-slate-400 ring-slate-200', <DashIcon key="i" />, 'Not needed'],
  } as const
  const [cls, icon, label] = map[status]
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset', cls)}>
      <span className="size-3">{icon}</span>
      {children ?? label}
    </span>
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-2xl bg-white shadow-[0_1px_2px_rgba(15,23,42,.06),0_8px_24px_-12px_rgba(15,23,42,.18)] ring-1 ring-slate-900/5', className)}>{children}</div>
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  disabled,
  className,
  type = 'button',
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost' | 'soft'
  disabled?: boolean
  className?: string
  type?: 'button' | 'submit'
}) {
  const v = {
    primary: 'bg-indigo-700 text-white hover:bg-indigo-800 shadow-sm shadow-indigo-900/20',
    soft: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100',
    ghost: 'text-slate-600 hover:bg-slate-100',
  }[variant]
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50',
        v,
        className,
      )}
    >
      {children}
    </button>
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

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 64 64" className="size-9">
        <rect width="64" height="64" rx="16" fill="#312e81" />
        <path d="M32 12 47 18v11c0 10-6.5 18.5-15 22-8.5-3.5-15-12-15-22V18z" fill="#4f46e5" />
        <path d="m25 32 5 5 10-11" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="47" cy="47" r="6" fill="#f59e0b" />
      </svg>
      <div className="text-left leading-tight">
        <div className="text-[17px] font-extrabold tracking-tight text-slate-900">PF Ready</div>
        <div className="text-[11px] font-medium text-slate-500">Check before you claim</div>
      </div>
    </div>
  )
}
