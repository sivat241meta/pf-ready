import type { FixStep, Lang } from '../lib/fixplan'
import { FIX_EN, LANG_LABEL } from '../lib/fixplan'
import type { Finding, Source } from '../lib/types'
import { Card, LangIcon, SourceBadge, WifiOffIcon, cx } from './ui'

export function FixPlan({
  findings,
  steps,
  lang,
  langSource,
  loading,
  offlineNote,
  onLang,
}: {
  findings: Finding[]
  steps: Pick<FixStep, 'code' | 'title' | 'body'>[]
  lang: Lang
  langSource: Source
  loading: boolean
  offlineNote: boolean
  onLang: (l: Lang) => void
}) {
  const sev = new Map(findings.map((f) => [f.code, f.severity]))
  return (
    <Card id="fix-plan" className="rise overflow-hidden">
      <div className="border-b border-zinc-100 px-5 py-4 md:px-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="display text-lg text-zinc-900">Your fix plan</h3>
            <p className="text-xs text-zinc-500">In order: fix the first one first. Other languages come from Gemini in the cloud, which gets issue codes only.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500">
            <span className="size-3.5 text-blue-600">
              <LangIcon />
            </span>
            8 languages
          </span>
        </div>
        <div role="tablist" aria-label="Language" className="no-print mt-3 flex flex-wrap gap-1.5">
          {(Object.keys(LANG_LABEL) as Lang[]).map((l) => (
            <button
              key={l}
              role="tab"
              aria-selected={lang === l}
              onClick={() => onLang(l)}
              className={cx(
                'rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 ring-inset transition',
                lang === l ? 'bg-emerald-600 text-white ring-emerald-600 shadow-sm' : 'bg-white text-zinc-600 ring-zinc-200 hover:ring-emerald-300 hover:text-zinc-900',
                l !== 'en' && `lang-${l} leading-tight`,
              )}
            >
              {LANG_LABEL[l]}
            </button>
          ))}
        </div>
      </div>

      {offlineNote && (
        <div className="flex items-start gap-2 border-b border-amber-100 bg-amber-50 px-5 py-2.5 text-xs font-medium text-amber-800 md:px-6">
          <span className="size-4 shrink-0">
            <WifiOffIcon />
          </span>
          You are offline. Indian languages need the cloud (Gemini Nano on the web has no Tamil or Hindi yet), so the plan is shown in English. The checks above still ran on this device.
        </div>
      )}

      <ol className={cx('divide-y divide-zinc-100', loading && 'animate-pulse opacity-50', lang !== 'en' && `lang-${lang}`)}>
        {steps.map((s, i) => {
          const blocker = sev.get(s.code) === 'block'
          return (
            <li key={s.code} className="flex gap-3 px-5 py-5 md:gap-4 md:px-6">
              <div
                className={cx(
                  'flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                  blocker ? 'bg-rose-600 text-white' : 'bg-amber-100 text-amber-800',
                )}
              >
                {i + 1}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-[15px] font-bold text-zinc-900">{s.title}</h4>
                  <span className={cx('rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide', blocker ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700')}>
                    {blocker ? 'Blocks claim' : 'Check'}
                  </span>
                </div>
                <p className="mt-1.5 text-[14px] leading-relaxed text-zinc-600">{s.body}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[12px]" lang="en">
                  <span className="rounded-md bg-zinc-50 px-2 py-1 text-zinc-600 ring-1 ring-zinc-200">
                    <b className="font-semibold text-zinc-800">Where:</b> {FIX_EN[s.code].where}
                  </span>
                  <span className="rounded-md bg-zinc-50 px-2 py-1 text-zinc-600 ring-1 ring-zinc-200">
                    <b className="font-semibold text-zinc-800">Who:</b> {FIX_EN[s.code].who}
                  </span>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      <div className="flex flex-col gap-2 border-t border-zinc-100 bg-zinc-50/60 px-5 py-3 sm:flex-row sm:items-center sm:justify-between md:px-6">
        <span className="text-[11px] text-zinc-500">Plan text written from public EPFO, UIDAI and Income Tax guidance. Always confirm on the official portal.</span>
        <SourceBadge source={langSource} />
      </div>
    </Card>
  )
}
