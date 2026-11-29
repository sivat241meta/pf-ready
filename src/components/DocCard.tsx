import { useRef, useState } from 'react'
import type { DocEntry, DocFields, DocKind } from '../lib/types'
import { formatDob, toIsoDate } from '../lib/validators'
import { Card, SourceBadge, UploadIcon, cx } from './ui'

export const DOC_META: Record<DocKind, { title: string; hint: string; tag: string; fields: { key: keyof DocFields; label: string; placeholder: string }[] }> = {
  aadhaar: {
    title: 'Aadhaar',
    tag: 'ID',
    hint: 'Front side photo. English text must be visible.',
    fields: [
      { key: 'name', label: 'Name', placeholder: 'As printed' },
      { key: 'dob', label: 'Date of birth', placeholder: 'DD-MM-YYYY' },
      { key: 'gender', label: 'Gender', placeholder: 'M / F / T' },
      { key: 'idNumber', label: 'Aadhaar number', placeholder: '12 digits or masked' },
    ],
  },
  pan: {
    title: 'PAN card',
    tag: 'Tax ID',
    hint: 'Front side photo.',
    fields: [
      { key: 'name', label: 'Name', placeholder: 'As printed' },
      { key: 'dob', label: 'Date of birth', placeholder: 'DD-MM-YYYY' },
      { key: 'idNumber', label: 'PAN', placeholder: 'AAAAA9999A' },
    ],
  },
  bank: {
    title: 'Bank passbook',
    tag: 'or cheque',
    hint: 'First page of passbook or a cancelled cheque.',
    fields: [
      { key: 'accountHolder', label: 'Account holder', placeholder: 'As printed' },
      { key: 'ifsc', label: 'IFSC', placeholder: 'ABCD0123456' },
      { key: 'accountLast4', label: 'Account (last 4)', placeholder: '1234' },
    ],
  },
  uan: {
    title: 'UAN profile',
    tag: 'EPFO',
    hint: 'Screenshot of your profile + KYC page on the EPFO member portal.',
    fields: [
      { key: 'name', label: 'Name', placeholder: 'As in EPFO' },
      { key: 'dob', label: 'Date of birth', placeholder: 'DD-MM-YYYY' },
      { key: 'gender', label: 'Gender', placeholder: 'M / F / T' },
      { key: 'aadhaarLast4', label: 'Aadhaar (last 4)', placeholder: '1234' },
      { key: 'bankIfsc', label: 'Bank IFSC', placeholder: 'ABCD0123456' },
      { key: 'bankLast4', label: 'Bank (last 4)', placeholder: '1234' },
    ],
  },
}

export function DocCard({
  kind,
  entry,
  preview,
  busy,
  onFile,
  onChange,
}: {
  kind: DocKind
  entry?: DocEntry
  preview?: string
  busy: boolean
  onFile: (f: File) => void
  onChange: (fields: DocFields) => void
}) {
  const meta = DOC_META[kind]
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
    <Card className="rise flex flex-col overflow-hidden">
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-bold text-slate-900">{meta.title}</h3>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{meta.tag}</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{meta.hint}</p>
        </div>
        {entry && <SourceBadge source={entry.source} ms={entry.ms} />}
      </div>

      <div className="px-5 pt-4">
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
            'relative flex h-36 w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition',
            drag ? 'border-indigo-500 bg-indigo-50' : preview ? 'border-slate-200 bg-slate-100' : 'border-slate-200 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/40',
            busy && 'scan-sweep',
          )}
          aria-label={`Add ${meta.title} photo`}
        >
          {preview ? (
            <img src={preview} alt={`${meta.title} preview`} className={cx('h-full w-full object-contain', busy && 'opacity-70')} />
          ) : (
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <span className="size-7 text-indigo-500">
                <UploadIcon />
              </span>
              <span className="text-sm font-medium">Drop a photo or click</span>
              <span className="text-[11px] text-slate-400">PNG or JPG · read on this laptop</span>
            </div>
          )}
          {busy && (
            <span className="absolute bottom-2 left-2 rounded-full bg-indigo-700/90 px-2.5 py-1 text-[11px] font-semibold text-white">
              Reading on this laptop…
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

      <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 px-5 pb-5 pt-4">
        {meta.fields.map((f) => (
          <label key={f.key} className={cx('block', (f.key === 'name' || f.key === 'accountHolder') && 'col-span-2')}>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{f.label}</span>
            <input
              value={val(f.key)}
              placeholder={f.placeholder}
              onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}
              onBlur={(e) => commit(f.key, e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
          </label>
        ))}
      </div>
    </Card>
  )
}
