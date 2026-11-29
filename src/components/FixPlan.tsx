import type { FixStep, Lang } from '../lib/fixplan'
import { LANG_LABEL } from '../lib/fixplan'
import type { Finding, Source } from '../lib/types'
import { Card, SourceBadge, WifiOffIcon, cx } from './ui'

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
    <Card className="rise overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900">Your fix plan</h3>
          <p className="text-xs text-slate-500">In order — fix the first one first. Translations get issue codes only.</p>
        </div>
        <div className="flex items-center gap-2">
          <div role="tablist" aria-label="Language" className="inline-flex rounded-xl bg-slate-100 p-1">
            {(Object.keys(LANG_LABEL) as Lang[]).map((l) => (
              <button
                key={l}
                role="tab"
                aria-selected={lang === l}
                onClick={() => onLang(l)}
                className={cx(
                  'rounded-lg px-3 py-1.5 text-sm font-semibold transition',
                  lang === l ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-800',
                  l !== 'en' && `lang-${l}`,
                )}
              >
                {LANG_LABEL[l]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {offlineNote && (
        <div className="flex items-center gap-2 border-b border-amber-100 bg-amber-50 px-6 py-2.5 text-xs font-medium text-amber-800">
          <span className="size-4">
            <WifiOffIcon />
          </span>
          You are offline. Tamil and Hindi need the cloud (Gemini Nano has no Tamil yet), so the plan is shown in English. The checks above still ran on this laptop.
        </div>
      )}

      <ol className={cx('divide-y divide-slate-100', loading && 'opacity-50 transition-opacity', lang !== 'en' && `lang-${lang}`)}>
        {steps.map((s, i) => {
          const blocker = sev.get(s.code) === 'block'
          return (
            <li key={s.code} className="flex gap-4 px-6 py-5">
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
                  <h4 className="text-[15px] font-bold text-slate-900">{s.title}</h4>
                  <span className={cx('rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide', blocker ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700')}>
                    {blocker ? 'Blocks claim' : 'Check'}
                  </span>
                </div>
                <p className="mt-1.5 text-[14px] leading-relaxed text-slate-600">{s.body}</p>
              </div>
            </li>
          )
        })}
      </ol>
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-3">
        <span className="text-[11px] text-slate-500">Plan text written from public EPFO, UIDAI and Income Tax guidance. Always confirm on the official portal.</span>
        <SourceBadge source={langSource} />
      </div>
    </Card>
  )
}
