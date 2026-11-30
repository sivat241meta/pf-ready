import type { FixStep, Lang } from '../lib/fixplan'
import { FIX_EN, LANG_LABEL } from '../lib/fixplan'
import type { Finding, Source } from '../lib/types'
import { PLAIN } from '../lib/explain'
import { issueIcon } from './rowIcon'
import { Card, CloudIcon, LangIcon, PeopleIcon, PinIcon, SourceBadge, WarnCircleIcon, WifiOffIcon, cx } from './ui'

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
  const rowOf = new Map(findings.map((f) => [f.code, f.row]))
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
                'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold ring-1 ring-inset transition',
                lang === l ? 'bg-emerald-600 text-white ring-emerald-600 shadow-sm' : 'bg-white text-zinc-600 ring-zinc-200 hover:ring-emerald-300 hover:text-zinc-900',
                l !== 'en' && `lang-${l} leading-tight`,
              )}
            >
              {LANG_LABEL[l]}
              {l !== 'en' && (
                <span className={cx('size-3', lang === l ? 'text-white/80' : 'text-blue-500')} aria-label="written by Gemini in the cloud">
                  <CloudIcon />
                </span>
              )}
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

      <ol className={cx('relative px-5 py-5 md:px-6', loading && 'animate-pulse opacity-50', lang !== 'en' && `lang-${lang}`)}>
        {steps.length > 1 && <span className="absolute bottom-10 left-[39px] top-10 hidden w-0.5 bg-zinc-200 sm:block md:left-[43px]" aria-hidden />}
        {steps.map((s, i) => {
          const blocker = sev.get(s.code) === 'block'
          return (
            <li key={s.code} className="relative flex gap-4 pb-5 last:pb-0 sm:pb-6">
              <div className="relative z-10 hidden shrink-0 sm:block">
                <span className={cx('flex size-10 items-center justify-center rounded-xl p-2.5 text-white shadow-sm ring-4 ring-white', blocker ? 'bg-rose-500' : 'bg-amber-500')}>
                  {issueIcon(s.code, rowOf.get(s.code))}
                </span>
                <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-[#0b2a6f] text-[10px] font-bold text-white ring-2 ring-white">{i + 1}</span>
              </div>
              <div className="min-w-0 flex-1 rounded-xl bg-zinc-50/70 p-3.5 ring-1 ring-zinc-200 sm:p-4">
                <div className="flex flex-wrap items-center gap-2">
                  {/* phones: the icon sits in the header so the text gets the full width */}
                  <span className={cx('relative flex size-8 shrink-0 items-center justify-center rounded-lg p-1.5 text-white sm:hidden', blocker ? 'bg-rose-500' : 'bg-amber-500')}>
                    {issueIcon(s.code, rowOf.get(s.code))}
                    <span className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-[#0b2a6f] text-[9px] font-bold text-white ring-2 ring-white">{i + 1}</span>
                  </span>
                  <h4 className="min-w-0 flex-1 text-[15px] font-bold text-zinc-900 sm:flex-none">{s.title}</h4>
                  <span className={cx('rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide', blocker ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800')}>
                    {blocker ? 'Blocks claim' : 'Check'}
                  </span>
                </div>
                {lang === 'en' && (
                  <p className="mt-1.5 flex items-start gap-1.5 text-[13px] font-semibold text-zinc-700">
                    <span className={cx('mt-0.5 size-4 shrink-0', blocker ? 'text-rose-500' : 'text-amber-500')}>
                      <WarnCircleIcon />
                    </span>
                    {PLAIN[s.code]}
                  </p>
                )}
                <p className="mt-2 text-[14px] leading-relaxed text-zinc-600">{s.body}</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2" lang="en">
                  <div className="flex items-start gap-2 rounded-lg bg-white px-3 py-2 ring-1 ring-zinc-200">
                    <span className="mt-0.5 size-4 shrink-0 text-blue-600">
                      <PinIcon />
                    </span>
                    <span className="text-[12px] leading-snug text-zinc-700">
                      <b className="block text-[10px] font-bold uppercase tracking-wide text-zinc-400">Where</b>
                      {FIX_EN[s.code].where}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 rounded-lg bg-white px-3 py-2 ring-1 ring-zinc-200">
                    <span className="mt-0.5 size-4 shrink-0 text-emerald-600">
                      <PeopleIcon />
                    </span>
                    <span className="text-[12px] leading-snug text-zinc-700">
                      <b className="block text-[10px] font-bold uppercase tracking-wide text-zinc-400">Who</b>
                      {FIX_EN[s.code].who}
                    </span>
                  </div>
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
