import type { ReactNode } from 'react'
import { cx } from './ui'

/** Four-point sparkle, used as a light accent. */
export function Sparkle({ className, color = '#ff9933', delay = 0 }: { className?: string; color?: string; delay?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={cx('twinkle pointer-events-none absolute', className)} style={{ animationDelay: `${delay}s` }} aria-hidden>
      <path d="M12 1.5c.6 5.2 2.3 8 8.5 10.5-6.2 2.5-7.9 5.3-8.5 10.5-.6-5.2-2.3-8-8.5-10.5C9.7 9.5 11.4 6.7 12 1.5z" fill={color} />
    </svg>
  )
}

/** Hand-drawn curved arrow. */
export function Doodle({ className, flip }: { className?: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 120 80" className={cx('pointer-events-none absolute text-blue-600/70', className)} style={flip ? { transform: 'scaleX(-1)' } : undefined} aria-hidden>
      <path d="M6 64 C 30 70, 62 58, 78 36 C 86 25, 92 16, 104 10" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="0" />
      <path d="M92 8 L105 9 L100 21" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Circular text that slowly rotates around a centre mark. */
export function RotatingBadge({ text, children, className }: { text: string; children: ReactNode; className?: string }) {
  return (
    <div className={cx('relative size-28', className)}>
      <svg viewBox="0 0 120 120" className="spin-slow absolute inset-0 size-full" aria-hidden>
        <defs>
          <path id="pfr-circle" d="M60 60 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0" />
        </defs>
        <circle cx="60" cy="60" r="58" fill="white" stroke="rgba(24,24,27,.08)" />
        <text fontSize="10.5" fontWeight="700" letterSpacing="3" fill="#18181b">
          <textPath href="#pfr-circle">{text}</textPath>
        </text>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  )
}

/** Small floating glass card used around hero photos. */
export function FloatCard({ className, children, delay = 0 }: { className?: string; children: ReactNode; delay?: number }) {
  return (
    <div
      className={cx('float-y absolute rounded-2xl bg-white/95 px-3 py-2.5 shadow-[0_18px_40px_-16px_rgba(24,24,27,.35)] ring-1 ring-zinc-900/5 backdrop-blur', className)}
      style={{ animationDelay: `${delay}s` }}
    >
      {children}
    </div>
  )
}
