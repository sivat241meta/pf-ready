import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cx } from './ui'

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** True once the element has scrolled into view (stays true). */
export function useInView<T extends Element>(threshold = 0.15, rootMargin = '0px 0px -8% 0px') {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    if (typeof IntersectionObserver === 'undefined' || reduced()) return setSeen(true)
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true)
          io.disconnect()
        }
      },
      { threshold, rootMargin },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [seen, threshold, rootMargin])
  return [ref, seen] as const
}

/** Fades and lifts its content in when scrolled into view. */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const [ref, seen] = useInView<HTMLDivElement>()
  return (
    <div
      ref={ref}
      className={cx('transition-[opacity,transform,filter] duration-700 ease-[cubic-bezier(.2,.7,.2,1)]', seen ? 'translate-y-0 opacity-100 blur-0' : 'translate-y-6 opacity-0 blur-[2px]', className)}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  )
}

/** Counts from 0 to `to` when scrolled into view. */
export function CountUp({ to, ms = 1200, prefix = '', suffix = '', decimals = 0 }: { to: number; ms?: number; prefix?: string; suffix?: string; decimals?: number }) {
  // Start as soon as any part is on screen, so a half-visible strip never sits at 0.
  const [ref, seen] = useInView<HTMLSpanElement>(0, '0px 0px 10% 0px')
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!seen) return
    if (reduced()) return setV(to)
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms)
      setV(to * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [seen, to, ms])
  return (
    <span ref={ref}>
      {prefix}
      {v.toFixed(decimals)}
      {suffix}
    </span>
  )
}

/** 0..1 for how far the page is scrolled. */
export function usePageProgress() {
  const [p, setP] = useState(0)
  useEffect(() => {
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const h = document.documentElement.scrollHeight - innerHeight
        setP(h > 0 ? Math.min(1, Math.max(0, scrollY / h)) : 0)
      })
    }
    on()
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => {
      removeEventListener('scroll', on)
      removeEventListener('resize', on)
      cancelAnimationFrame(raf)
    }
  }, [])
  return p
}

/** Thin brand-gradient bar under the header that grows as you scroll. */
export function ScrollProgress() {
  const p = usePageProgress()
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px]" aria-hidden>
      <div className="h-full origin-left bg-gradient-to-r from-saffron via-emerald-500 to-blue-600" style={{ transform: `scaleX(${p})` }} />
    </div>
  )
}

/** Round back-to-top button with a ring that fills as you scroll. */
export function BackToTop() {
  const p = usePageProgress()
  const r = 21
  const c = 2 * Math.PI * r
  return (
    <button
      onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className={cx(
        'no-print fixed bottom-5 right-5 z-30 flex size-12 items-center justify-center rounded-full bg-white shadow-[0_10px_24px_-10px_rgba(24,24,27,.45)] ring-1 ring-zinc-200 transition duration-300 hover:-translate-y-0.5',
        p > 0.08 ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
      )}
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r={r} fill="none" stroke="#f1f1f4" strokeWidth="3" />
        <circle cx="24" cy="24" r={r} fill="none" stroke="#138808" strokeWidth="3" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} />
      </svg>
      <svg viewBox="0 0 24 24" className="relative size-5 text-zinc-800" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 19V5M6 11l6-6 6 6" />
      </svg>
    </button>
  )
}

/** Heading whose words slide up one by one when scrolled into view. `accent` words get the brand gradient. */
export function WordReveal({ text, accent, className }: { text: string; accent?: string; className?: string }) {
  const [ref, seen] = useInView<HTMLHeadingElement>(0.3)
  const words = [...text.split(' ').map((w) => ({ w, a: false })), ...(accent ? accent.split(' ').map((w) => ({ w, a: true })) : [])]
  return (
    <h2 ref={ref} className={className}>
      {words.map(({ w, a }, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <span
            className={cx('inline-block transition-[transform,opacity] duration-700 ease-[cubic-bezier(.2,.7,.2,1)]', a && 'grad-text', seen ? 'translate-y-0 opacity-100' : 'translate-y-[105%] opacity-0')}
            style={{ transitionDelay: `${i * 55}ms` }}
          >
            {w}
          </span>
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </h2>
  )
}

/** Hand-drawn underline that draws itself in. */
export function Swoosh({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 20" preserveAspectRatio="none" className={cx('swoosh pointer-events-none absolute -bottom-2 left-0 h-3 w-full', className)} aria-hidden>
      <path d="M3 14 C 60 4, 140 3, 297 9" fill="none" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

/** 0..1 for how far an element has been scrolled through the middle of the screen. */
export function useScrollFill<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [p, setP] = useState(0)
  useEffect(() => {
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const el = ref.current
        if (!el) return
        const r = el.getBoundingClientRect()
        const mid = innerHeight * 0.6
        setP(Math.min(1, Math.max(0, (mid - r.top) / r.height)))
      })
    }
    on()
    addEventListener('scroll', on, { passive: true })
    return () => {
      removeEventListener('scroll', on)
      cancelAnimationFrame(raf)
    }
  }, [])
  return [ref, p] as const
}
