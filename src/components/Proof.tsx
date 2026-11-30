import { useMemo, useSyncExternalStore } from 'react'
import { getNet, kb, needlesFrom, scanNet, subscribeNet, type NetReport } from '../lib/netwatch'
import type { DocEntry, DocKind } from '../lib/types'
import { CheckIcon, LockIcon, cx } from './ui'

export interface PhotoStats {
  count: number
  bytes: number
}

export function useNetReport(docs: Partial<Record<DocKind, DocEntry>>): NetReport {
  const list = useSyncExternalStore(subscribeNet, getNet)
  const needles = useMemo(() => needlesFrom(docs), [docs])
  return useMemo(() => scanNet(list, needles), [list, needles])
}

/** The "wow" card on the result page: the app's own measurement of what left the device. */
export function ProofCard({ docs, photos, onOpen }: { docs: Partial<Record<DocKind, DocEntry>>; photos: PhotoStats; onOpen: () => void }) {
  const r = useNetReport(docs)
  const clean = r.totalFound === 0
  const noPhoto = photos.count === 0 || r.largest < photos.bytes / Math.max(1, photos.count) / 2
  return (
    <div className={cx('rise relative overflow-hidden rounded-2xl p-6 text-white md:p-8', clean ? 'bg-zinc-900' : 'bg-rose-900')}>
      <div className="pointer-events-none absolute inset-0 opacity-50 [background:radial-gradient(500px_220px_at_10%_0%,#138808_0%,transparent_60%),radial-gradient(500px_220px_at_100%_100%,#ff9933_0%,transparent_60%)]" />
      <div className="relative grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
        <div className="flex items-center gap-4">
          <div className="display text-[72px] leading-none text-emerald-400 md:text-[88px]">{r.totalFound}</div>
          <div className="max-w-[220px] text-[14px] leading-snug text-zinc-300">
            {clean ? (
              <>
                of your personal values found in <b className="text-white">{r.requests}</b> request{r.requests === 1 ? '' : 's'} this page sent ({kb(r.bytesOut)})
              </>
            ) : (
              <>personal values found in requests. See the receipt for where.</>
            )}
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
            <span className="size-4">
              <LockIcon />
            </span>
            Network check, measured on this device
          </div>
          <p className="display mt-2 text-[22px] leading-snug text-white md:text-[26px]">
            {clean
              ? photos.count > 0 && noPhoto
                ? `Your ${photos.count} photo${photos.count === 1 ? '' : 's'} (${kb(photos.bytes)}) never left this device.`
                : 'Your documents never left this device.'
              : 'Something left this device that should not have.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {r.results.map((x) => (
              <span key={x.label} className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', x.found ? 'bg-rose-500/20 text-rose-200 ring-rose-400/40' : 'bg-white/5 text-zinc-200 ring-white/15')}>
                {!x.found && (
                  <span className="size-3 text-emerald-400">
                    <CheckIcon />
                  </span>
                )}
                {x.label} <b className="font-mono text-white">{x.found}</b>
              </span>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-zinc-400">
            <span>
              Largest request: <b className="text-zinc-200">{kb(r.largest)}</b>
              {photos.count > 0 && noPhoto && ' · too small to carry a photo'}
            </span>
            <button onClick={onOpen} className="no-print font-semibold text-emerald-400 underline-offset-4 hover:underline">
              See every request →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Detailed list for the privacy receipt. */
export function NetSection({ docs }: { docs: Partial<Record<DocKind, DocEntry>> }) {
  const r = useNetReport(docs)
  return (
    <div>
      <h3 className="mt-6 text-xs font-bold uppercase tracking-wider text-zinc-400">Network check</h3>
      <p className="mt-2 text-[13px] leading-relaxed text-zinc-600">
        Since this check started, this page sent <b className="text-zinc-900">{r.requests}</b> request{r.requests === 1 ? '' : 's'} ({kb(r.bytesOut)}). Each was searched for your values:
      </p>
      <ul className="mt-2 divide-y divide-zinc-100 rounded-xl bg-zinc-50 px-3">
        {r.results.length === 0 && <li className="py-2 text-xs text-zinc-500">Add documents to search for your values.</li>}
        {r.results.map((x) => (
          <li key={x.label} className="flex items-center justify-between py-2 text-[13px]">
            <span className="text-zinc-700">{x.label}</span>
            <span className={cx('font-mono font-bold', x.found ? 'text-rose-700' : 'text-emerald-700')}>{x.found ? `found in ${x.hosts.join(', ')}` : '0 found'}</span>
          </li>
        ))}
      </ul>
      {r.hosts.length > 0 && (
        <>
          <div className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Where requests went</div>
          <ul className="mt-1 space-y-1">
            {[...r.hosts].sort((a, b) => a.host.localeCompare(b.host)).map((h) => (
              <li key={h.host} className="flex items-center justify-between gap-2 text-[12px]">
                <span className="truncate font-mono text-zinc-700">{h.host}</span>
                <span className="shrink-0 font-mono tabular-nums text-zinc-500">
                  {h.requests} · {kb(h.bytes)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
        Counts requests made by this page's code (fetch, XHR, beacons), including downloads. Short values such as gender and last-4 digits are not searched because they would match random text. The reCAPTCHA check runs in its own frame and is not visible here.
      </p>
    </div>
  )
}
