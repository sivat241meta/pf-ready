import { useEffect, useRef, useState } from 'react'
import type { FixStep, Lang } from '../lib/fixplan'
import { FIX_EN, LANG_LABEL, LANG_NAME } from '../lib/fixplan'
import { pickVoice, SPEECH_LOCALE, stepSpeech } from '../lib/speech'
import type { Finding, Source } from '../lib/types'
import { plainFor } from '../lib/explain'
import { useT } from '../lib/i18n'
import { issueIcon } from './rowIcon'
import { Card, CloudIcon, LangIcon, PeopleIcon, PinIcon, SourceBadge, SpeakerIcon, StopIcon, WarnCircleIcon, WifiOffIcon, cx } from './ui'

/** Voices the browser offers (they arrive late in Chrome, so listen for voiceschanged). */
function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => (typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices()))
  useEffect(() => {
    if (typeof speechSynthesis === 'undefined') return
    const load = () => setVoices(speechSynthesis.getVoices())
    load()
    speechSynthesis.addEventListener('voiceschanged', load)
    return () => speechSynthesis.removeEventListener('voiceschanged', load)
  }, [])
  return voices
}

/**
 * Reads the plan aloud with the browser's own speech (no network), one step at a time, in the
 * plan's language. If this device has no voice for that language, it stays off.
 */
function useReadAloud(steps: Pick<FixStep, 'title' | 'body'>[], lang: Lang) {
  const voices = useVoices()
  const voice = pickVoice(voices, lang)
  const [reading, setReading] = useState<number | null>(null)
  const run = useRef(0)
  const stop = () => {
    run.current++
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
    setReading(null)
  }
  // A new language or new plan text stops the current reading.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => stop, [lang, steps])
  const play = () => {
    if (!voice || typeof speechSynthesis === 'undefined') return
    stop()
    const id = ++run.current
    const say = (i: number) => {
      if (id !== run.current) return
      if (i >= steps.length) return setReading(null)
      const u = new SpeechSynthesisUtterance(stepSpeech(i, steps[i].title, steps[i].body))
      u.voice = voice
      u.lang = voice.lang || SPEECH_LOCALE[lang]
      u.rate = 0.95
      u.onstart = () => id === run.current && setReading(i)
      u.onend = () => say(i + 1)
      u.onerror = () => id === run.current && setReading(null)
      speechSynthesis.speak(u)
    }
    setReading(0)
    say(0)
  }
  return { available: !!voice, reading, play, stop }
}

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
  const { t, lang: ui } = useT()
  const speech = useReadAloud(steps, lang)
  const speaking = speech.reading !== null
  return (
    <Card id="fix-plan" className="rise overflow-hidden">
      <div className="border-b border-zinc-100 px-5 py-4 md:px-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="display text-lg text-zinc-900">{t('plan.title')}</h3>
            <p className="text-xs text-zinc-500">{t('plan.sub')}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500">
              <span className="size-3.5 text-blue-600">
                <LangIcon />
              </span>
              {t('plan.langs', { n: Object.keys(LANG_LABEL).length })}
            </span>
            <span title={speech.available ? undefined : t('listen.none', { lang: LANG_NAME[lang] })} className="no-print">
              <button
                type="button"
                onClick={() => (speaking ? speech.stop() : speech.play())}
                disabled={!speech.available || loading}
                aria-pressed={speaking}
                className={cx(
                  'inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold ring-1 ring-inset transition disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-0',
                  speaking ? 'bg-emerald-600 text-white ring-emerald-600' : 'bg-white text-zinc-700 ring-zinc-200 hover:bg-zinc-50 hover:ring-emerald-300',
                )}
              >
                <span className={cx('size-4', speaking ? 'text-white' : 'text-emerald-600')}>{speaking ? <StopIcon /> : <SpeakerIcon />}</span>
                {speaking ? t('listen.stop') : t('listen.play')}
              </button>
            </span>
          </div>
        </div>
        <div role="tablist" aria-label="Language" className="no-print mt-3 flex flex-wrap gap-1.5">
          {(Object.keys(LANG_LABEL) as Lang[]).map((l) => (
            <button
              key={l}
              role="tab"
              aria-selected={lang === l}
              onClick={() => onLang(l)}
              className={cx(
                'inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold ring-1 ring-inset transition sm:min-h-0',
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
          {t('plan.offline')}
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
              <div className={cx('min-w-0 flex-1 rounded-xl p-3.5 ring-1 transition-colors sm:p-4', speech.reading === i ? 'bg-emerald-50 ring-2 ring-emerald-400' : 'bg-zinc-50/70 ring-zinc-200')} aria-current={speech.reading === i ? 'step' : undefined}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 sm:gap-2">
                  {/* phones: the icon sits in the header so the text gets the full width */}
                  <span className={cx('relative flex size-8 shrink-0 items-center justify-center rounded-lg p-1.5 text-white sm:hidden', blocker ? 'bg-rose-500' : 'bg-amber-500')}>
                    {issueIcon(s.code, rowOf.get(s.code))}
                    <span className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-[#0b2a6f] text-[9px] font-bold text-white ring-2 ring-white">{i + 1}</span>
                  </span>
                  <h4 className="min-w-0 flex-1 text-[15px] font-bold text-zinc-900 sm:flex-none">{s.title}</h4>
                  <span className="w-full pl-11 sm:w-auto sm:pl-0">
                    <span className={cx('inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide', blocker ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800')}>
                      {blocker ? t('v.blocks') : t('v.check')}
                    </span>
                  </span>
                </div>
                {(lang === 'en' || lang === ui) && (
                  <p className="mt-1.5 flex items-start gap-1.5 text-[13px] font-semibold text-zinc-700">
                    <span className={cx('mt-0.5 size-4 shrink-0', blocker ? 'text-rose-500' : 'text-amber-500')}>
                      <WarnCircleIcon />
                    </span>
                    {plainFor(ui, s.code)}
                  </p>
                )}
                <p className="mt-2 text-[14px] leading-relaxed text-zinc-600">{s.body}</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div className="flex items-start gap-2 rounded-lg bg-white px-3 py-2 ring-1 ring-zinc-200">
                    <span className="mt-0.5 size-4 shrink-0 text-blue-600">
                      <PinIcon />
                    </span>
                    <span className="text-[12px] leading-snug text-zinc-700">
                      <b className="block text-[10px] font-bold uppercase tracking-wide text-zinc-400">{t('plan.where')}</b>
                      {FIX_EN[s.code].where}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 rounded-lg bg-white px-3 py-2 ring-1 ring-zinc-200">
                    <span className="mt-0.5 size-4 shrink-0 text-emerald-600">
                      <PeopleIcon />
                    </span>
                    <span className="text-[12px] leading-snug text-zinc-700">
                      <b className="block text-[10px] font-bold uppercase tracking-wide text-zinc-400">{t('plan.who')}</b>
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
        <span className="text-[11px] text-zinc-500">{t('plan.foot')}</span>
        <SourceBadge source={langSource} />
      </div>
    </Card>
  )
}
