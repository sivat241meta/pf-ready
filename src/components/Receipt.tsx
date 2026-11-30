import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { useT } from '../lib/i18n'
import { counts, getSteps, subscribe } from '../lib/receipt'
import { CloudIcon, CrossIcon, GearIcon, LockIcon, PenIcon, cx } from './ui'

const ICON = { on_device: <LockIcon />, in_cloud: <CloudIcon />, code: <GearIcon />, manual: <PenIcon /> }
const TONE = {
  on_device: 'bg-emerald-100 text-emerald-700',
  in_cloud: 'bg-blue-100 text-blue-700',
  code: 'bg-zinc-100 text-zinc-600',
  manual: 'bg-amber-100 text-amber-700',
}
const NAME = { on_device: 'On this device', in_cloud: 'Cloud', code: 'Code', manual: 'Typed' }
const BAR = { on_device: 'bg-emerald-500', in_cloud: 'bg-blue-600', code: 'bg-zinc-400', manual: 'bg-amber-500' }

export function useReceipt() {
  return useSyncExternalStore(subscribe, getSteps)
}

export function ReceiptButton({ onClick }: { onClick: () => void }) {
  const steps = useReceipt()
  const { t } = useT()
  const c = counts(steps)
  const n = c.personalFieldsToCloud
  return (
    <button
      onClick={onClick}
      aria-label={`Privacy receipt: ${n} personal fields sent to cloud`}
      title="Open the privacy receipt"
      className="group flex items-center gap-2.5 whitespace-nowrap py-1.5 pl-2 pr-3 text-left transition-colors hover:bg-zinc-50 sm:pr-3.5"
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-zinc-50 p-[7px] text-zinc-500 ring-1 ring-inset ring-zinc-200 transition-colors group-hover:bg-emerald-50 group-hover:text-emerald-700 group-hover:ring-emerald-100">
        <LockIcon />
      </span>
      <span className="leading-none">
        <span className="hidden text-[10px] font-semibold uppercase tracking-[0.09em] text-zinc-400 sm:block">{t('a.label')}</span>
        <span className="block text-[13px] font-semibold text-zinc-800 sm:mt-1">
          <b className={cx('font-mono tabular-nums', n === 0 ? 'text-emerald-700' : 'text-rose-700')}>{n}</b>
          <span className="hidden sm:inline"> {t('a.value')}</span>
        </span>
      </span>
    </button>
  )
}

export function ReceiptDrawer({ open, onClose, children }: { open: boolean; onClose: () => void; children?: ReactNode }) {
  const steps = useReceipt()
  const c = counts(steps)
  const payloads = steps.filter((s) => s.payload)
  const maxMs = Math.max(1, ...steps.map((s) => s.ms))
  const totalMs = steps.reduce((a, s) => a + s.ms, 0)

  // Lock the page behind while open (no jump: html keeps a stable scrollbar gutter), close on Escape.
  // onClose lives in a ref so live receipt updates never re-run this effect (that caused a flicker).
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current()
    addEventListener('keydown', onKey)
    return () => {
      html.style.overflow = prev
      removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className={cx('fixed inset-0 z-50', open ? 'pointer-events-auto' : 'pointer-events-none')} aria-hidden={!open}>
      <div className={cx('absolute inset-0 bg-zinc-900/40 backdrop-blur-[2px] transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')} onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Privacy receipt"
        className={cx(
          'absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-3xl bg-white shadow-2xl transition-[translate,transform,visibility] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] will-change-transform',
          'sm:inset-x-auto sm:inset-y-0 sm:right-0 sm:max-h-none sm:w-[440px] sm:rounded-none sm:rounded-l-3xl',
          open ? 'translate-y-0 sm:translate-x-0' : 'invisible translate-y-full sm:translate-x-full sm:translate-y-0',
        )}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-zinc-200 sm:hidden" aria-hidden />
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4 sm:px-6 sm:pt-[max(20px,env(safe-area-inset-top))]">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 p-2 text-emerald-700 ring-1 ring-emerald-200">
              <LockIcon />
            </span>
            <div>
              <h2 className="display text-lg leading-tight text-zinc-900">Privacy receipt</h2>
              <p className="text-xs text-zinc-500">Where every step of this check ran</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="flex size-9 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900">
            <span className="size-5">
              <CrossIcon />
            </span>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(24px,env(safe-area-inset-bottom))] sm:px-6">
          <div className="relative mt-4 overflow-hidden rounded-2xl bg-zinc-900 p-4 text-white">
            <div className="pointer-events-none absolute inset-0 opacity-60 [background:radial-gradient(300px_140px_at_0%_0%,#138808,transparent_70%),radial-gradient(300px_140px_at_100%_100%,#ff9933,transparent_70%)]" />
            <div className="relative flex items-center gap-3">
              <span className="display text-5xl leading-none text-emerald-400">{c.personalFieldsToCloud}</span>
              <span className="text-[13px] leading-snug text-zinc-200">
                personal fields sent to the cloud
                <span className="block text-[11px] text-zinc-400">
                  {steps.length} steps · {(totalMs / 1000).toFixed(1)} s in total
                </span>
              </span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 py-4">
            <Stat n={c.onDevice} label="On this device" tone="text-emerald-700" />
            <Stat n={c.cloud} label="Cloud calls" tone="text-blue-700" />
            <Stat n={c.personalFieldsToCloud} label="Personal fields sent" tone="text-emerald-700" />
          </div>

          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Steps</h3>
          {steps.length === 0 ? (
            <p className="mt-2 rounded-xl bg-zinc-50 p-4 text-sm text-zinc-500">Nothing has run yet.</p>
          ) : (
            <ol className="mt-2 divide-y divide-zinc-100 rounded-xl ring-1 ring-zinc-200">
              {steps.map((s, idx) => (
                <li key={s.id} className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5">
                  <span className={cx('flex size-7 items-center justify-center rounded-lg p-1.5', TONE[s.source])}>{ICON[s.source]}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-zinc-800">{s.step}</span>
                    {s.note && <span className="block truncate text-[11px] text-zinc-500">{s.note}</span>}
                    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-zinc-100">
                      <span
                        className={cx('grow-x block h-full rounded-full', BAR[s.source])}
                        style={{ width: `${Math.max(4, (s.ms / maxMs) * 100)}%`, animationDelay: `${idx * 70}ms` }}
                      />
                    </span>
                  </span>
                  <span className="text-right text-[11px] leading-tight text-zinc-500">
                    <span className="block font-semibold text-zinc-700">{NAME[s.source]}</span>
                    {s.ms ? <span className="font-mono tabular-nums">{s.ms < 100 ? `${s.ms} ms` : `${(s.ms / 1000).toFixed(1)} s`}</span> : null}
                  </span>
                </li>
              ))}
            </ol>
          )}

          <h3 className="mt-6 text-xs font-bold uppercase tracking-wider text-zinc-400">Exactly what the cloud saw</h3>
          {payloads.length === 0 ? (
            <p className="mt-2 rounded-xl bg-zinc-50 p-3 text-xs text-zinc-500">Nothing. Every step so far ran on this device or in code.</p>
          ) : (
            payloads.map((p) => (
              <pre key={p.id} className="mt-2 overflow-x-auto rounded-xl bg-zinc-900 p-3 text-[11px] leading-relaxed text-emerald-300">
                {`// ${p.step}\n{ "issues": [${p
                  .payload!.split(',')
                  .map((x) => `"${x}"`)
                  .join(', ')}] }`}
              </pre>
            ))
          )}
          <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
            Before any cloud call, a guard scans the request for Aadhaar, PAN, phone, account, IFSC, dates and your own name words, and blocks it if it finds one.
          </p>
          {children}
        </div>
      </aside>
    </div>
  )
}

function Stat({ n, label, tone }: { n: number; label: string; tone: string }) {
  return (
    <div className="rounded-xl bg-zinc-50 p-3 text-center">
      <div className={cx('display text-2xl', tone)}>{n}</div>
      <div className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">{label}</div>
    </div>
  )
}
