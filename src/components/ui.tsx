import { useT } from '../lib/i18n'
import {
  RotateCcw as LRotateCcw,
  Square as LSquare,
  Volume2 as LVolume2,
  Braces as LBraces,
  Cpu as LCpu,
  Database as LDatabase,
  Globe as LGlobe,
  KeyRound as LKeyRound,
  Timer as LTimer,
  CalendarDays as LCalendarDays,
  Camera as LCamera,
  CircleAlert as LCircleAlert,
  CircleCheck as LCircleCheck,
  CircleX as LCircleX,
  DoorOpen as LDoorOpen,
  MapPin as LMapPin,
  ShieldCheck as LShieldCheck,
  SwitchCamera as LSwitchCamera,
  Users as LUsers,
  Wand2 as LWand2,
  ArrowRight as LArrowRight,
  ArrowUpRight as LArrowUpRight,
  Check as LCheck,
  Cloud as LCloud,
  CreditCard as LCreditCard,
  IdCard as LIdCard,
  ImageUp as LImageUp,
  Landmark as LLandmark,
  Languages as LLanguages,
  Laptop as LLaptop,
  Lock as LLock,
  Menu as LMenu,
  Minus as LMinus,
  PenLine as LPenLine,
  Printer as LPrinter,
  Settings2 as LSettings2,
  Share2 as LShare2,
  Smartphone as LSmartphone,
  Sparkles as LSparkles,
  TriangleAlert as LTriangleAlert,
  UserRound as LUserRound,
  WifiOff as LWifiOff,
  X as LX,
} from 'lucide-react'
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
  const { t } = useT()
  return (
    <span className={cx('inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset', s.cls)}>
      <span className="size-3.5">{s.icon}</span>
      {t(`src.${source}`)}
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
  /** Pill with a round arrow badge at the end. */
  arrow?: boolean
}) {
  const v = {
    primary: 'btn-primary btn-shine text-white',
    dark: 'btn-dark btn-shine text-white',
    outline: 'bg-white/80 text-zinc-900 ring-[1.5px] ring-inset ring-zinc-900/15 backdrop-blur hover:ring-emerald-600/60 hover:-translate-y-px',
    soft: 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
    ghost: 'text-zinc-600 hover:bg-zinc-100',
  }[variant]
  const badge = variant === 'outline' ? 'bg-emerald-600 text-white' : 'bg-white text-emerald-700'
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cx(
        'group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-lg px-5 py-2.5 text-sm font-semibold transition duration-200 active:scale-[.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none',
        arrow && 'pr-1.5 py-1.5',
        v,
        className,
      )}
    >
      {children}
      {arrow && (
        <span className={cx('ml-1 flex size-8 shrink-0 items-center justify-center rounded-md shadow-sm transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5', badge, variant === 'dark' && 'text-zinc-900')}>
          <LArrowUpRight className="size-4" strokeWidth={2.6} aria-hidden />
        </span>
      )}
    </button>
  )
}

/** Round "play" mark used inside dark buttons. */
export function PlayDot() {
  return (
    <span className="flex size-6 items-center justify-center rounded-md bg-white/15 ring-1 ring-white/25 transition group-hover:bg-white/25">
      <svg viewBox="0 0 24 24" className="ml-0.5 size-3 fill-white" aria-hidden>
        <path d="M7 4v16l13-8z" />
      </svg>
    </span>
  )
}

// ---- Icons: lucide (ISC licence), sized by their wrapper, inherit currentColor

const I = { className: 'size-full', strokeWidth: 2, 'aria-hidden': true } as const
export function LockIcon() {
  return <LLock {...I} />
}
export function CloudIcon() {
  return <LCloud {...I} />
}
export function GearIcon() {
  return <LSettings2 {...I} />
}
export function PenIcon() {
  return <LPenLine {...I} />
}
export function CheckIcon() {
  return <LCheck {...I} strokeWidth={3} />
}
export function CrossIcon() {
  return <LX {...I} strokeWidth={3} />
}
export function WarnIcon() {
  return <LTriangleAlert {...I} strokeWidth={2.4} />
}
export function DashIcon() {
  return <LMinus {...I} strokeWidth={3} />
}
export function UploadIcon() {
  return <LImageUp {...I} />
}
export function ArrowRight() {
  return <LArrowRight className="size-4" strokeWidth={2.4} aria-hidden />
}
export function WifiOffIcon() {
  return <LWifiOff {...I} />
}
export function MenuIcon() {
  return <LMenu {...I} />
}
export function PhoneIcon() {
  return <LSmartphone {...I} />
}
export function LaptopIcon() {
  return <LLaptop {...I} />
}
export function IdIcon() {
  return <LIdCard {...I} />
}
export function BankIcon() {
  return <LLandmark {...I} />
}
export function CardIcon() {
  return <LCreditCard {...I} />
}
export function UserIcon() {
  return <LUserRound {...I} />
}
export function SparkIcon() {
  return <LSparkles {...I} />
}
export function LangIcon() {
  return <LLanguages {...I} />
}
export function PrintIcon() {
  return <LPrinter {...I} />
}
export function ShareIcon() {
  return <LShare2 {...I} />
}

export function DatabaseIcon() {
  return <LDatabase {...I} />
}
export function GlobeIcon() {
  return <LGlobe {...I} />
}
export function ArrowUpRightIcon() {
  return <LArrowUpRight {...I} />
}
export function ResetIcon() {
  return <LRotateCcw {...I} />
}
export function SpeakerIcon() {
  return <LVolume2 {...I} />
}
export function StopIcon() {
  return <LSquare {...I} />
}
export function CpuIcon() {
  return <LCpu {...I} />
}
export function KeyIcon() {
  return <LKeyRound {...I} />
}
export function TimerIcon() {
  return <LTimer {...I} />
}
export function CodeIcon() {
  return <LBraces {...I} />
}
export function CalendarIcon() {
  return <LCalendarDays {...I} />
}
export function CameraIcon() {
  return <LCamera {...I} />
}
export function OkCircleIcon() {
  return <LCircleCheck {...I} />
}
export function WarnCircleIcon() {
  return <LCircleAlert {...I} />
}
export function BadCircleIcon() {
  return <LCircleX {...I} />
}
export function ExitIcon() {
  return <LDoorOpen {...I} />
}
export function PinIcon() {
  return <LMapPin {...I} />
}
export function ShieldIcon() {
  return <LShieldCheck {...I} />
}
export function SwitchCameraIcon() {
  return <LSwitchCamera {...I} />
}
export function PeopleIcon() {
  return <LUsers {...I} />
}
export function WandIcon() {
  return <LWand2 {...I} />
}

/** Android robot (from work created and shared by Google, CC BY 3.0). */
export function AndroidIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-full" fill="currentColor" aria-hidden>
      <path d="M17.6 9.48l1.84-3.18a.38.38 0 0 0-.66-.38l-1.86 3.22a11.4 11.4 0 0 0-9.84 0L5.22 5.92a.38.38 0 0 0-.66.38L6.4 9.48A10.78 10.78 0 0 0 1 18h22a10.78 10.78 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 1.25-1.25A1.25 1.25 0 0 1 7 15.25zm10 0A1.25 1.25 0 1 1 18.25 14 1.25 1.25 0 0 1 17 15.25z" />
    </svg>
  )
}

/** Chrome-on-laptop mark: a laptop outline (no browser logo). */

export function LogoMark({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="pfr-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#138808" />
          <stop offset=".55" stopColor="#0e7354" />
          <stop offset="1" stopColor="#0b2a6f" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#pfr-g)" />
      <path d="M32 12 47 18v11c0 10-6.5 18.5-15 22-8.5-3.5-15-12-15-22V18z" fill="#fff" fillOpacity=".18" />
      <path d="m24.5 32 5.5 5.5 10-11" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="48" cy="48" r="6.5" fill="#ff9933" stroke="#fff" strokeWidth="2.5" />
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

