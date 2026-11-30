import { useSyncExternalStore, type ReactNode } from 'react'
import { counts, getSteps, subscribe } from '../lib/receipt'
import { CloudIcon, GearIcon, LockIcon, PenIcon, cx } from './ui'

const ICON = { on_device: <LockIcon />, in_cloud: <CloudIcon />, code: <GearIcon />, manual: <PenIcon /> }
const TONE = {
  on_device: 'bg-emerald-100 text-emerald-700',
  in_cloud: 'bg-blue-100 text-blue-700',
  code: 'bg-zinc-100 text-zinc-600',
  manual: 'bg-amber-100 text-amber-700',
}
const NAME = { on_device: 'On this device', in_cloud: 'Cloud', code: 'Code', manual: 'Typed' }

export function useReceipt() {
  return useSyncExternalStore(subscribe, getSteps)
}

export function ReceiptButton({ onClick }: { onClick: () => void }) {
  const steps = useReceipt()
  const c = counts(steps)
  return (
    <button
      onClick={onClick}
      aria-label={`Privacy receipt: ${c.personalFieldsToCloud} personal fields sent to cloud`}
      className="group inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200 transition hover:bg-emerald-100 sm:px-3"
    >
      <span className="size-3.5">
        <LockIcon />
      </span>
      <span className="hidden sm:inline">Sent to cloud:</span>
      <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-emerald-700 ring-1 ring-emerald-200">{c.personalFieldsToCloud}</span>
    </button>
  )
}

export function ReceiptDrawer({ open, onClose, children }: { open: boolean; onClose: () => void; children?: ReactNode }) {
  const steps = useReceipt()
  const c = counts(steps)
  const payloads = steps.filter((s) => s.payload)
  return (
    <div className={cx('fixed inset-0 z-50 transition', open ? 'pointer-events-auto' : 'pointer-events-none')} aria-hidden={!open}>
      <div className={cx('absolute inset-0 bg-zinc-900/30 backdrop-blur-[2px] transition-opacity', open ? 'opacity-100' : 'opacity-0')} onClick={onClose} />
      <aside
        role="dialog"
        aria-label="Privacy receipt"
        className={cx(
          'absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white transition-[translate,transform,visibility] duration-300',
          open ? 'translate-x-0 shadow-2xl' : 'invisible translate-x-full',
        )}
      >
        <div className="flex items-start justify-between border-b border-zinc-100 px-6 pb-5 pt-[max(20px,env(safe-area-inset-top))]">
          <div>
            <h2 className="display text-xl text-zinc-900">Privacy receipt</h2>
            <p className="text-xs text-zinc-500">Where every step of this check ran.</p>
          </div>
          <button onClick={onClose} className="rounded-lg px-2 py-1 text-sm font-semibold text-zinc-500 hover:bg-zinc-100">
            Close
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 px-6 py-5">
          <Stat n={c.onDevice} label="On this device" tone="text-emerald-700" />
          <Stat n={c.cloud} label="Cloud calls" tone="text-blue-700" />
          <Stat n={c.personalFieldsToCloud} label="Personal fields sent" tone="text-emerald-700" />
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {steps.length === 0 ? (
            <p className="rounded-xl bg-zinc-50 p-4 text-sm text-zinc-500">Nothing has run yet.</p>
          ) : (
            <ol className="relative space-y-3 border-l border-zinc-200 pl-5">
              {steps.map((s) => (
                <li key={s.id} className="relative">
                  <span className={cx('absolute -left-[31px] top-0.5 flex size-5 items-center justify-center rounded-full p-1', TONE[s.source])}>{ICON[s.source]}</span>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-zinc-800">{s.step}</span>
                    <span className="shrink-0 text-[11px] text-zinc-400">
                      {NAME[s.source]}
                      {s.ms ? ` · ${s.ms} ms` : ''}
                    </span>
                  </div>
                  {s.note && <p className="text-xs text-zinc-500">{s.note}</p>}
                </li>
              ))}
            </ol>
          )}

          <h3 className="mt-6 text-xs font-bold uppercase tracking-wider text-zinc-400">Exactly what the cloud saw</h3>
          {payloads.length === 0 ? (
            <p className="mt-2 rounded-xl bg-zinc-50 p-3 text-xs text-zinc-500">Nothing. Every step so far ran on this laptop or in code.</p>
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
