import { useCallback, useEffect, useRef, useState } from 'react'
import type { DocEntry, DocFields, DocKind } from '../lib/types'
import { formatDob, toIsoDate } from '../lib/validators'
import { fieldHint, type HintField } from '../lib/hints'
import { useT, type Key, type T } from '../lib/i18n'
import { CameraModal } from './CameraModal'
import { BankIcon, CameraIcon, Card, CardIcon, IdIcon, OkCircleIcon, SourceBadge, UploadIcon, UserIcon, WandIcon, WarnCircleIcon, cx } from './ui'

type FieldMeta = { key: keyof DocFields; label: Key; placeholder: string | Key; mode?: 'numeric' | 'text'; caps?: boolean }

const DOC_LOOK: Record<DocKind, { icon: React.ReactNode; tone: string }> = {
  aadhaar: { icon: <IdIcon />, tone: 'bg-emerald-500' },
  pan: { icon: <CardIcon />, tone: 'bg-blue-600' },
  bank: { icon: <BankIcon />, tone: 'bg-teal-600' },
  uan: { icon: <UserIcon />, tone: 'bg-amber-500' },
}

/** Titles, hints and field labels are translation keys (see src/lib/i18n.ts). */
export const DOC_META: Record<DocKind, { title: Key; hint: Key; tag: Key; fields: FieldMeta[] }> = {
  aadhaar: {
    title: 'doc.aadhaar',
    tag: 'tag.aadhaar',
    hint: 'hint.aadhaar',
    fields: [
      { key: 'name', label: 'f.name', placeholder: 'ph.asPrinted' },
      { key: 'dob', label: 'f.dob', placeholder: 'DD-MM-YYYY', mode: 'numeric' },
      { key: 'gender', label: 'f.gender', placeholder: 'M / F / T', caps: true },
      { key: 'idNumber', label: 'f.aadhaarNo', placeholder: 'ph.aadhaar', mode: 'numeric' },
    ],
  },
  pan: {
    title: 'doc.pan',
    tag: 'tag.pan',
    hint: 'hint.pan',
    fields: [
      { key: 'name', label: 'f.name', placeholder: 'ph.asPrinted' },
      { key: 'dob', label: 'f.dob', placeholder: 'DD-MM-YYYY', mode: 'numeric' },
      { key: 'idNumber', label: 'f.pan', placeholder: 'AAAAA9999A', caps: true },
    ],
  },
  bank: {
    title: 'doc.bank',
    tag: 'tag.bank',
    hint: 'hint.bank',
    fields: [
      { key: 'accountHolder', label: 'f.holder', placeholder: 'ph.asPrinted' },
      { key: 'ifsc', label: 'f.ifsc', placeholder: 'ABCD0123456', caps: true },
      { key: 'accountLast4', label: 'f.acc4', placeholder: '1234', mode: 'numeric' },
    ],
  },
  uan: {
    title: 'doc.uan',
    tag: 'tag.uan',
    hint: 'hint.uan',
    fields: [
      { key: 'name', label: 'f.name', placeholder: 'ph.asEpfo' },
      { key: 'dob', label: 'f.dob', placeholder: 'DD-MM-YYYY', mode: 'numeric' },
      { key: 'gender', label: 'f.gender', placeholder: 'M / F / T', caps: true },
      { key: 'aadhaarLast4', label: 'f.aadhaar4', placeholder: '1234', mode: 'numeric' },
      { key: 'bankIfsc', label: 'f.bankIfsc', placeholder: 'ABCD0123456', caps: true },
      { key: 'bankLast4', label: 'f.bank4', placeholder: '1234', mode: 'numeric' },
    ],
  },
}

export function DocCard({
  kind,
  entry,
  preview,
  busy,
  canRead,
  onFile,
  onChange,
  all,
  engine = 'nano',
}: {
  kind: DocKind
  entry?: DocEntry
  preview?: string
  busy: boolean
  canRead: boolean
  onFile: (f: Blob) => void
  onChange: (fields: DocFields) => void
  /** All documents, for live cross-checks of name, date of birth and gender. */
  all?: Partial<Record<DocKind, DocEntry>>
  /** What reads the photo on this device: Gemini Nano, or the text scanner where Nano is missing. */
  engine?: 'nano' | 'scanner'
}) {
  const meta = DOC_META[kind]
  const { t } = useT()
  const title = t(meta.title)
  const look = DOC_LOOK[kind]
  const input = useRef<HTMLInputElement>(null)
  const cam = useRef<HTMLInputElement>(null)
  const [camOpen, setCamOpen] = useState(false)
  const closeCam = useCallback(() => setCamOpen(false), [])
  const [drag, setDrag] = useState(false)
  const fields = entry?.fields ?? {}

  const show = (k: keyof DocFields) => (k === 'dob' ? formatDob(fields.dob) : ((fields[k] as string) ?? ''))
  const [draft, setDraft] = useState<Record<string, string>>({})
  const val = (k: keyof DocFields) => draft[k] ?? show(k)

  const commit = (k: keyof DocFields, v: string) => {
    const next: DocFields = { ...fields }
    if (k === 'dob') next.dob = toIsoDate(v) ?? (v ? undefined : undefined)
    else if (k === 'gender') next.gender = (v.trim().toUpperCase().charAt(0) as DocFields['gender']) || undefined
    else (next[k] as string | undefined) = v.trim() || undefined
    setDraft((d) => {
      const { [k]: _, ...rest } = d
      return rest
    })
    onChange(next)
  }

  return (
    <Card id={`doc-${kind}`} className={cx('rise flex scroll-mt-24 flex-col overflow-hidden transition-shadow', entry?.source === 'on_device' && 'ring-2 ring-emerald-500/40')}>
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-lg p-[7px] text-white', look.tone)}>{look.icon}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="display text-[17px] text-zinc-900">{title}</h3>
              <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">{t(meta.tag)}</span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500">{t(meta.hint)}</p>
          </div>
        </div>
        {entry && <SourceBadge source={entry.source} ms={entry.ms} />}
      </div>

      <div className="px-4 pt-4 sm:px-5">
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setDrag(true)
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDrag(false)
            const f = e.dataTransfer.files?.[0]
            if (f) onFile(f)
          }}
          className={cx(
            'relative flex w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition',
            'h-44',
            drag ? 'border-emerald-500 bg-emerald-50' : preview ? 'border-zinc-200 bg-zinc-100' : 'border-zinc-200 bg-zinc-50 hover:border-emerald-300 hover:bg-emerald-50/40',
            busy && 'scan-sweep',
          )}
          aria-label={`${t('up.upload')}: ${title}`}
        >
          {preview ? (
            <img src={preview} alt={title} className={cx('h-full w-full object-contain', busy && 'opacity-70')} />
          ) : (
            canRead ? (
              <div className="flex flex-col items-center gap-2 text-zinc-500">
                <span className="size-7 text-emerald-600">
                  <UploadIcon />
                </span>
                <span className="text-sm font-medium">{t('up.drop')}</span>
                <span className="px-3 text-center text-[11px] text-zinc-400">{t('up.note')}</span>
              </div>
            ) : (
              <div className="flex items-center gap-3 px-4 text-left text-zinc-500">
                <span className="size-6 shrink-0 text-zinc-400">
                  <UploadIcon />
                </span>
                <span>
                  <span className="block text-sm font-medium text-zinc-600">{t('up.optional')}</span>
                  <span className="text-[11px] text-zinc-400">{t('up.stays')}</span>
                </span>
              </div>
            )
          )}
          {busy && <ReadingSteps engine={engine} t={t} />}
          {preview && !busy && (
            <span className="absolute bottom-2 right-2 rounded-md bg-white/95 px-2 py-1 text-[11px] font-semibold text-zinc-700 shadow ring-1 ring-zinc-200">{t('up.replace')}</span>
          )}
        </button>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[13px] font-semibold text-zinc-700 ring-1 ring-zinc-200 transition hover:bg-zinc-50 hover:ring-zinc-300 disabled:opacity-50"
          >
            <span className="size-4 text-emerald-600">
              <UploadIcon />
            </span>
            {t('up.upload')}
          </button>
          <button
            type="button"
            onClick={() => (isTouch() ? cam.current?.click() : setCamOpen(true))}
            disabled={busy}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[13px] font-semibold text-zinc-700 ring-1 ring-zinc-200 transition hover:bg-zinc-50 hover:ring-zinc-300 disabled:opacity-50"
          >
            <span className="size-4 text-blue-600">
              <CameraIcon />
            </span>
            {t('up.take')}
          </button>
        </div>
        <CameraModal open={camOpen} title={title} onClose={closeCam} onCapture={onFile} />
        {/* phones: the native camera app (autofocus, flash); laptops: the in-app camera above */}
        <input
          ref={cam}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onFile(f)
            e.target.value = ''
          }}
        />
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onFile(f)
            e.target.value = ''
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-x-3 gap-y-3 px-4 pb-5 pt-4 min-[420px]:grid-cols-2 sm:px-5">
        {meta.fields.map((f) => {
          const hf: HintField | null = f.key === 'name' || f.key === 'accountHolder' ? 'name' : f.key === 'dob' ? 'dob' : f.key === 'gender' ? 'gender' : null
          const hint = hf && all && !draft[f.key] ? fieldHint(kind, hf, all) : null
          const filled = !!fields[f.key]
          return (
            <div key={`${f.key}-${filled ? 1 : 0}`} className={cx('min-w-0', (f.key === 'name' || f.key === 'accountHolder') && 'min-[420px]:col-span-2')}>
              <label className="block">
                <span className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                  {t(f.label)}
                  {hint && (
                    <span className={cx('inline-flex items-center gap-1 normal-case tracking-normal', hint.state === 'agree' ? 'text-emerald-700' : 'text-amber-700')}>
                      <span className="size-3.5">{hint.state === 'agree' ? <OkCircleIcon /> : <WarnCircleIcon />}</span>
                      {hint.state === 'agree' ? t('hint.matches') : t('hint.differs')}
                    </span>
                  )}
                </span>
                <span className="relative mt-1 block">
                  <input
                    value={val(f.key)}
                    placeholder={f.placeholder.includes('.') && !f.placeholder.includes(' ') ? t(f.placeholder as Key) : f.placeholder}
                    inputMode={f.mode}
                    autoCapitalize={f.caps ? 'characters' : 'words'}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}
                    onBlur={(e) => commit(f.key, e.target.value)}
                    className={cx(
                      'w-full rounded-lg border bg-white px-3 py-2.5 text-base text-zinc-900 outline-none transition placeholder:text-zinc-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 sm:py-2 sm:text-sm',
                      filled && entry?.source === 'on_device' && 'fill-flash',
                      hint?.state === 'differ' ? 'border-amber-300' : hint?.state === 'agree' ? 'border-emerald-200' : 'border-zinc-200',
                    )}
                  />
                </span>
              </label>
              {hint?.likelyMisread && hint.others && (
                <div className="step-in mt-1.5 flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[12px] text-amber-900 ring-1 ring-amber-200">
                  <span className="size-3.5 shrink-0 text-amber-600">
                    <WandIcon />
                  </span>
                  <span className="min-w-0 flex-1">
                    {t('hint.misread')} <b className="font-mono">{hf === 'dob' ? formatDob(hint.others) : hint.others}</b>
                  </span>
                  <button type="button" onClick={() => commit(f.key, kind === 'aadhaar' && hf === 'name' ? titleCase(hint.others!) : hint.others!)} className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-300 hover:bg-amber-100">
                    {t('hint.use')}
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Card>
  )
}

/** The checking process, step by step, shown over the photo while Gemini Nano reads it. */
function ReadingSteps({ engine, t }: { engine: 'nano' | 'scanner'; t: T }) {
  const [ms, setMs] = useState(0)
  useEffect(() => {
    const start = performance.now()
    const id = setInterval(() => setMs(performance.now() - start), 100)
    return () => clearInterval(id)
  }, [])
  const steps = [
    { label: t('read.stays'), done: true },
    { label: engine === 'nano' ? t('read.nano') : t('read.scanner'), done: ms > 1400 },
    { label: t('read.fields'), done: false },
  ]
  const current = steps.findIndex((x) => !x.done)
  return (
    <span className="absolute inset-x-2 bottom-2 rounded-xl bg-white/95 p-2.5 text-left shadow-lg ring-1 ring-zinc-900/5 backdrop-blur">
      <span className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-emerald-700">
        <span>{t('read.title')}</span>
        <span className="font-mono tabular-nums text-zinc-400">{(ms / 1000).toFixed(1)} s</span>
      </span>
      <span className="mt-1.5 grid gap-1">
        {steps.map((st, i) => (
          <span key={st.label} className="step-in flex items-center gap-2 text-[12px]" style={{ animationDelay: `${i * 120}ms` }}>
            {st.done ? (
              <span className="flex size-4 items-center justify-center rounded-full bg-emerald-600 p-[3px] text-white">
                <svg viewBox="0 0 24 24" className="size-full" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>
              </span>
            ) : i === current ? (
              <span className="size-4 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
            ) : (
              <span className="size-4 rounded-full border-2 border-zinc-200" />
            )}
            <span className={cx(st.done ? 'text-zinc-800' : i === current ? 'font-semibold text-zinc-900' : 'text-zinc-400')}>{st.label}</span>
          </span>
        ))}
      </span>
    </span>
  )
}

/** Phones and tablets: use the native camera app through the file input. */
function isTouch() {
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
}

/** Aadhaar prints names in Title Case; other documents often use CAPITALS. */
function titleCase(v: string) {
  return v.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase())
}
