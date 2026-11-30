import { useRef, useState } from 'react'
import type { DocEntry, DocFields, DocKind } from '../lib/types'
import { formatDob, toIsoDate } from '../lib/validators'
import { BankIcon, Card, CardIcon, IdIcon, SourceBadge, UploadIcon, UserIcon, cx } from './ui'

type FieldMeta = { key: keyof DocFields; label: string; placeholder: string; mode?: 'numeric' | 'text'; caps?: boolean }

const DOC_LOOK: Record<DocKind, { icon: React.ReactNode; tone: string }> = {
  aadhaar: { icon: <IdIcon />, tone: 'bg-emerald-500' },
  pan: { icon: <CardIcon />, tone: 'bg-sky-500' },
  bank: { icon: <BankIcon />, tone: 'bg-violet-500' },
  uan: { icon: <UserIcon />, tone: 'bg-amber-500' },
}

export const DOC_META: Record<DocKind, { title: string; hint: string; tag: string; fields: FieldMeta[] }> = {
  aadhaar: {
    title: 'Aadhaar',
    tag: 'ID',
    hint: 'Front side photo. English text must be visible.',
    fields: [
      { key: 'name', label: 'Name', placeholder: 'As printed' },
      { key: 'dob', label: 'Date of birth', placeholder: 'DD-MM-YYYY', mode: 'numeric' },
      { key: 'gender', label: 'Gender', placeholder: 'M / F / T', caps: true },
      { key: 'idNumber', label: 'Aadhaar number', placeholder: '12 digits or masked', mode: 'numeric' },
    ],
  },
  pan: {
    title: 'PAN card',
    tag: 'Tax ID',
    hint: 'Front side photo.',
    fields: [
      { key: 'name', label: 'Name', placeholder: 'As printed' },
      { key: 'dob', label: 'Date of birth', placeholder: 'DD-MM-YYYY', mode: 'numeric' },
      { key: 'idNumber', label: 'PAN', placeholder: 'AAAAA9999A', caps: true },
    ],
  },
  bank: {
    title: 'Bank passbook',
    tag: 'or cheque',
    hint: 'First page of passbook or a cancelled cheque.',
    fields: [
      { key: 'accountHolder', label: 'Account holder', placeholder: 'As printed' },
      { key: 'ifsc', label: 'IFSC', placeholder: 'ABCD0123456', caps: true },
      { key: 'accountLast4', label: 'Account (last 4)', placeholder: '1234', mode: 'numeric' },
    ],
  },
  uan: {
    title: 'UAN profile',
    tag: 'EPFO',
    hint: 'Screenshot of your profile + KYC page on the EPFO member portal.',
    fields: [
      { key: 'name', label: 'Name', placeholder: 'As in EPFO' },
      { key: 'dob', label: 'Date of birth', placeholder: 'DD-MM-YYYY', mode: 'numeric' },
      { key: 'gender', label: 'Gender', placeholder: 'M / F / T', caps: true },
      { key: 'aadhaarLast4', label: 'Aadhaar (last 4)', placeholder: '1234', mode: 'numeric' },
      { key: 'bankIfsc', label: 'Bank IFSC', placeholder: 'ABCD0123456', caps: true },
      { key: 'bankLast4', label: 'Bank (last 4)', placeholder: '1234', mode: 'numeric' },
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
}: {
  kind: DocKind
  entry?: DocEntry
  preview?: string
  busy: boolean
  canRead: boolean
  onFile: (f: File) => void
  onChange: (fields: DocFields) => void
}) {
  const meta = DOC_META[kind]
  const look = DOC_LOOK[kind]
  const input = useRef<HTMLInputElement>(null)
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
    <Card id={`doc-${kind}`} className="rise flex scroll-mt-24 flex-col overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-lg p-[7px] text-white', look.tone)}>{look.icon}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="display text-[17px] text-zinc-900">{meta.title}</h3>
              <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">{meta.tag}</span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500">{meta.hint}</p>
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
            'h-32',
            drag ? 'border-emerald-500 bg-emerald-50' : preview ? 'border-zinc-200 bg-zinc-100' : 'border-zinc-200 bg-zinc-50 hover:border-emerald-300 hover:bg-emerald-50/40',
            busy && 'scan-sweep',
          )}
          aria-label={`Add ${meta.title} photo`}
        >
          {preview ? (
            <img src={preview} alt={`${meta.title} preview`} className={cx('h-full w-full object-contain', busy && 'opacity-70')} />
          ) : (
            canRead ? (
              <div className="flex flex-col items-center gap-2 text-zinc-500">
                <span className="size-7 text-emerald-600">
                  <UploadIcon />
                </span>
                <span className="text-sm font-medium">Drop a photo or click</span>
                <span className="text-[11px] text-zinc-400">PNG or JPG · read on this device</span>
              </div>
            ) : (
              <div className="flex items-center gap-3 px-4 text-left text-zinc-500">
                <span className="size-6 shrink-0 text-zinc-400">
                  <UploadIcon />
                </span>
                <span>
                  <span className="block text-sm font-medium text-zinc-600">Optional: add a photo to look at while you type</span>
                  <span className="text-[11px] text-zinc-400">It stays on this device</span>
                </span>
              </div>
            )
          )}
          {busy && (
            <span className="absolute bottom-2 left-2 rounded-full bg-emerald-700/90 px-2.5 py-1 text-[11px] font-semibold text-white">
              Reading on this device…
            </span>
          )}
        </button>
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onFile(f)
            e.target.value = ''
          }}
        />
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-3 px-4 pb-5 pt-4 sm:px-5">
        {meta.fields.map((f) => (
          <label key={f.key} className={cx('block min-w-0', (f.key === 'name' || f.key === 'accountHolder') && 'col-span-2')}>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">{f.label}</span>
            <input
              value={val(f.key)}
              placeholder={f.placeholder}
              inputMode={f.mode}
              autoCapitalize={f.caps ? 'characters' : 'words'}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}
              onBlur={(e) => commit(f.key, e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-base text-zinc-900 outline-none transition placeholder:text-zinc-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 sm:py-2 sm:text-sm"
            />
          </label>
        ))}
      </div>
    </Card>
  )
}
