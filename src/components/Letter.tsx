import { useState } from 'react'
import { draftLetter, type Models } from '../lib/ai'
import { fillLetter, letterValues, partsToText, tidyLetter, type Part } from '../lib/letter'
import { logStep } from '../lib/receipt'
import type { DocEntry, DocKind, IssueCode } from '../lib/types'
import { useT } from '../lib/i18n'
import { Button, Card, CloudIcon, LockIcon, PrintIcon, SourceBadge, cx } from './ui'

/**
 * Hybrid in one feature: Gemini in the cloud writes the request to the employer from issue codes only,
 * with placeholders; this device fills in the worker's own details. Filled values are highlighted.
 */
export function Letter({ codes, docs, models }: { codes: IssueCode[]; docs: Partial<Record<DocKind, DocEntry>>; models: Models | null }) {
  const [state, setState] = useState<'idle' | 'writing' | 'done' | 'failed'>('idle')
  const [subject, setSubject] = useState('')
  const [parts, setParts] = useState<Part[]>([])
  const [copied, setCopied] = useState(false)
  const { t, lang } = useT()

  if (codes.length === 0) return null

  async function write() {
    setState('writing')
    const r = await draftLetter(models, codes)
    if (!r) return setState('failed')
    const t0 = performance.now()
    const values = letterValues(docs)
    const filled = fillLetter(tidyLetter(r.body), values)
    logStep({ step: 'Fill your details into the request', source: 'code', ms: Math.max(1, Math.round(performance.now() - t0)), sentToCloud: 0, note: 'On this device: the cloud never saw these values' })
    setSubject(r.subject)
    setParts(filled)
    setState('done')
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${partsToText(parts)}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard blocked */
    }
  }

  const filledCount = parts.filter((p) => 'key' in p && p.known).length

  return (
    <Card className="rise overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 px-5 py-4 md:px-6">
        <div className="max-w-2xl">
          <h3 className="display text-lg text-zinc-900">{t('l.title')}</h3>
          <p className="mt-0.5 text-[13px] leading-relaxed text-zinc-600">
            {t('l.d1')}
            <b className="text-zinc-900">{t('l.d2')}</b>
            {t('l.d3')}
            <b className="text-zinc-900">{t('l.d4')}</b>
            {t('l.d5')}
            {lang !== 'en' && <span className="mt-1 block text-[12px] text-zinc-500">{t('l.english')}</span>}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700 ring-1 ring-inset ring-blue-200">
            <span className="size-3">
              <CloudIcon />
            </span>
            {t('l.cloud')}
          </span>
          <span className="text-zinc-300">→</span>
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
            <span className="size-3">
              <LockIcon />
            </span>
            {t('l.device')}
          </span>
        </div>
      </div>

      <div className="px-5 py-5 md:px-6">
        {state === 'idle' && (
          <Button onClick={write} arrow className="px-5 py-2.5">
            {t('l.write')}
          </Button>
        )}
        {state === 'writing' && (
          <div className="space-y-2" aria-label="Writing the request">
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
              <span className="size-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
              {t('l.writing')}
            </div>
            <div className="h-3 w-11/12 animate-pulse rounded bg-zinc-100" />
            <div className="h-3 w-3/4 animate-pulse rounded bg-zinc-100" />
            <div className="h-3 w-5/6 animate-pulse rounded bg-zinc-100" />
          </div>
        )}
        {state === 'failed' && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
            {t('l.failed')}
            <Button variant="outline" onClick={write}>
              {t('l.retry')}
            </Button>
          </div>
        )}
        {state === 'done' && (
          <div>
            <div lang="en" className="rounded-xl bg-[#fffdf8] p-5 font-sans shadow-inner ring-1 ring-zinc-200 md:p-7">
              <div className="text-[13px] text-zinc-500">
                Subject: <span className="font-semibold text-zinc-900">{subject}</span>
              </div>
              <div className="mt-4 whitespace-pre-wrap font-serif text-[15px] leading-relaxed text-zinc-800">
                {parts.map((p, i) =>
                  'text' in p ? (
                    <span key={i}>{p.text}</span>
                  ) : (
                    <mark
                      key={i}
                      title={p.known ? t('l.markOk') : t('l.markMissing')}
                      className={cx('rounded px-1 font-sans text-[14px] font-semibold', p.known ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900')}
                    >
                      {p.value}
                    </mark>
                  ),
                )}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <SourceBadge source="in_cloud" />
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  <span className="size-3.5">
                    <LockIcon />
                  </span>
                  {t('l.filled', { n: filledCount })}
                </span>
              </div>
              <div className="no-print flex gap-2">
                <Button variant="outline" onClick={copy}>
                  {copied ? t('l.copied') : t('l.copy')}
                </Button>
                <Button variant="outline" onClick={() => print()}>
                  <span className="size-4">
                    <PrintIcon />
                  </span>
                  {t('a.pdf')}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}
