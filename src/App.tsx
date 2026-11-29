import { useEffect, useMemo, useRef, useState } from 'react'
import { createModels, extractDoc, nanoStatus, summarize, translateSteps, warmUpDevice, type Models, type NanoStatus } from './lib/ai'
import { initFirebase, logCheck } from './lib/firebase'
import { FIX_EN, type FixStep, type Lang } from './lib/fixplan'
import { toJpeg } from './lib/image'
import { counts, getSteps, logStep, resetReceipt } from './lib/receipt'
import { cloudPayload, evaluate } from './lib/rules'
import { PERSONAS, specimenUrl, type Persona } from './lib/samples'
import type { Answer, Answers, CheckResult, DocEntry, DocFields, DocKind, Source } from './lib/types'
import { DocCard } from './components/DocCard'
import { FixPlan } from './components/FixPlan'
import { MatchGrid, Verdict } from './components/Results'
import { ReceiptButton, ReceiptDrawer } from './components/Receipt'
import { ArrowRight, Button, Card, CloudIcon, GearIcon, LockIcon, Logo, cx } from './components/ui'

type Stage = 'start' | 'docs' | 'result'
const KINDS: DocKind[] = ['aadhaar', 'pan', 'bank', 'uan']

export default function App() {
  const [stage, setStage] = useState<Stage>('start')
  const [models, setModels] = useState<Models | null>(null)
  const [nano, setNanoState] = useState<NanoStatus>('unsupported')
  const nanoRef = useRef<NanoStatus>('unsupported')
  const setNano = (n: NanoStatus) => {
    nanoRef.current = n
    setNanoState(n)
  }
  const [progress, setProgress] = useState<number | null>(null)
  const [rulesVersion, setRulesVersion] = useState('2026-11-30')
  const [online, setOnline] = useState(navigator.onLine)
  const [docs, setDocs] = useState<Partial<Record<DocKind, DocEntry>>>({})
  const [previews, setPreviews] = useState<Partial<Record<DocKind, string>>>({})
  const [busy, setBusy] = useState<Partial<Record<DocKind, boolean>>>({})
  const [answers, setAnswers] = useState<Answers>({ claimType: 'final', exitMarked: 'unknown', bankKycApproved: 'unknown' })
  const [result, setResult] = useState<CheckResult | null>(null)
  const [summary, setSummary] = useState<{ text: string; source: Source }>({ text: '', source: 'code' })
  const [lang, setLang] = useState<Lang>('en')
  const [plan, setPlan] = useState<{ steps: Pick<FixStep, 'code' | 'title' | 'body'>[]; source: Source; offline: boolean; loading: boolean }>({
    steps: [],
    source: 'code',
    offline: false,
    loading: false,
  })
  const [receiptOpen, setReceiptOpen] = useState(false)
  const started = useRef(0)

  useEffect(() => {
    initFirebase().then((h) => {
      if (!h) return
      setModels(createModels(h.ai, h.cloudModel))
      setRulesVersion(h.rulesVersion)
    })
    nanoStatus().then(setNano)
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    addEventListener('online', on)
    addEventListener('offline', off)
    return () => {
      removeEventListener('online', on)
      removeEventListener('offline', off)
    }
  }, [])

  async function begin() {
    resetReceipt()
    started.current = performance.now()
    setStage('docs')
    // Must follow a user gesture: may trigger the one-time Gemini Nano download, or load it into memory.
    await prepareDevice()
  }

  async function prepareDevice() {
    if (!models || nanoRef.current === 'unavailable' || nanoRef.current === 'unsupported') return
    setProgress(0)
    await warmUpDevice(models, (p) => setProgress(p))
    setProgress(null)
    setNano(await nanoStatus())
  }

  async function readImage(kind: DocKind, blob: Blob) {
    setBusy((b) => ({ ...b, [kind]: true }))
    try {
      if (!blob.type.startsWith('image/')) throw new Error('not an image')
      const img = await toJpeg(blob)
      setPreviews((p) => ({ ...p, [kind]: img.previewUrl }))
      const r = await extractDoc(nanoRef.current === 'available' ? models : null, kind, img)
      setDocs((d) => ({ ...d, [kind]: { kind, fields: { ...d[kind]?.fields, ...r.fields }, source: r.source, ms: r.ms } }))
      return r
    } catch (e) {
      console.warn('[pf-ready] could not read image', e)
      return { fields: {}, source: 'manual' as const, ms: 0 }
    } finally {
      setBusy((b) => ({ ...b, [kind]: false }))
    }
  }

  async function loadPersona(p: Persona) {
    resetReceipt()
    started.current = performance.now()
    setResult(null)
    setAnswers(p.answers)
    setDocs({})
    setPreviews({})
    setStage('docs')
    await prepareDevice()
    for (const k of KINDS) {
      try {
        const blob = await fetch(specimenUrl(p.id, k)).then((r) => (r.ok ? r.blob() : Promise.reject(new Error('no specimen'))))
        const r = await readImage(k, blob)
        if (r.source === 'manual') {
          // No on-device model in this browser: fill the specimen values so the rest of the demo still works.
          setDocs((d) => ({ ...d, [k]: { kind: k, fields: p.fields[k], source: 'manual', ms: 0 } }))
        }
      } catch {
        setDocs((d) => ({ ...d, [k]: { kind: k, fields: p.fields[k], source: 'manual', ms: 0 } }))
      }
    }
  }

  async function runCheck() {
    const r = evaluate(docs, answers)
    logStep({ step: `Compare ${Object.keys(docs).length} documents · ${r.findings.length} findings`, source: 'code', ms: 1, sentToCloud: 0 })
    setResult(r)
    setStage('result')
    setLang('en')
    const codes = cloudPayload(r)
    setPlan({ steps: codes.map((c) => FIX_EN[c]), source: 'code', offline: false, loading: false })
    scrollTo({ top: 0, behavior: 'smooth' })
    const s = await summarize(models, codes, r.ready)
    setSummary(s)
    const c = counts(getSteps())
    logCheck({ issues: codes, onDeviceSteps: c.onDevice, cloudSteps: c.cloud, manualSteps: c.manual, durationMs: Math.round(performance.now() - started.current) })
  }

  async function changeLang(l: Lang) {
    setLang(l)
    if (!result) return
    const codes = cloudPayload(result)
    if (l === 'en') return setPlan({ steps: codes.map((c) => FIX_EN[c]), source: 'code', offline: false, loading: false })
    setPlan((p) => ({ ...p, loading: true }))
    const t = await translateSteps(models, codes, l)
    if (t) setPlan({ steps: t.steps, source: t.source, offline: false, loading: false })
    else setPlan({ steps: codes.map((c) => FIX_EN[c]), source: 'code', offline: !navigator.onLine || !models, loading: false })
  }

  const haveCore = !!docs.aadhaar && !!docs.uan
  const anyBusy = Object.values(busy).some(Boolean)

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
          <button onClick={() => setStage('start')} aria-label="Home">
            <Logo />
          </button>
          <div className="flex items-center gap-2">
            <NanoPill status={nano} progress={progress} hasFirebase={!!models} online={online} />
            <ReceiptButton onClick={() => setReceiptOpen(true)} />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20">
        {stage === 'start' && <Start onBegin={begin} onPersona={loadPersona} />}

        {stage === 'docs' && (
          <section className="pt-10">
            <Steps current={1} />
            <div className="mt-6 flex flex-col gap-4">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Add your documents</h1>
                <p className="mt-2 max-w-2xl text-slate-600">
                  Photos are read by Gemini Nano <b>inside this browser</b>. Nothing is uploaded. Check each field — you can correct anything.
                </p>
              </div>
              <SampleBar onPersona={loadPersona} />
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {KINDS.map((k) => (
                <DocCard
                  key={k}
                  kind={k}
                  entry={docs[k]}
                  preview={previews[k]}
                  busy={!!busy[k]}
                  onFile={(f) => readImage(k, f)}
                  onChange={(fields: DocFields) => setDocs((d) => ({ ...d, [k]: { kind: k, fields, source: d[k]?.source === 'on_device' ? 'on_device' : 'manual', ms: d[k]?.ms ?? 0 } }))}
                />
              ))}
            </div>

            <Card className="rise mt-5 p-6">
              <h3 className="text-base font-bold text-slate-900">Two quick questions</h3>
              <div className="mt-4 grid gap-5 md:grid-cols-3">
                <Segment
                  label="What are you claiming?"
                  value={answers.claimType}
                  options={[
                    ['final', 'Final settlement'],
                    ['advance', 'Advance / partial'],
                  ]}
                  onChange={(v) => setAnswers((a) => ({ ...a, claimType: v as Answers['claimType'] }))}
                />
                <Segment
                  label="Has your employer marked your exit date?"
                  value={answers.exitMarked}
                  disabled={answers.claimType !== 'final'}
                  options={[
                    ['yes', 'Yes'],
                    ['no', 'No'],
                    ['unknown', 'Not sure'],
                  ]}
                  onChange={(v) => setAnswers((a) => ({ ...a, exitMarked: v as Answer }))}
                />
                <Segment
                  label="Is bank KYC shown as approved?"
                  value={answers.bankKycApproved}
                  options={[
                    ['yes', 'Yes'],
                    ['no', 'No'],
                    ['unknown', 'Not sure'],
                  ]}
                  onChange={(v) => setAnswers((a) => ({ ...a, bankKycApproved: v as Answer }))}
                />
              </div>
            </Card>

            <div className="sticky bottom-4 z-30 mt-6 flex justify-end">
              <Button onClick={runCheck} disabled={!haveCore || anyBusy} className="px-6 py-3 text-base shadow-lg shadow-indigo-900/25">
                {anyBusy ? 'Reading…' : haveCore ? 'Check my claim' : 'Add Aadhaar and UAN profile to check'}
                <ArrowRight />
              </Button>
            </div>
          </section>
        )}

        {stage === 'result' && result && (
          <section className="space-y-5 pt-10">
            <Steps current={2} />
            <Verdict result={result} summary={summary.text || '…'} summarySource={summary.source} />
            <MatchGrid result={result} />
            {plan.steps.length > 0 && (
              <FixPlan findings={result.findings} steps={plan.steps} lang={lang} langSource={plan.source} loading={plan.loading} offlineNote={plan.offline} onLang={changeLang} />
            )}
            <div className="flex flex-wrap justify-between gap-3 pt-2">
              <Button variant="ghost" onClick={() => setStage('docs')}>
                ← Edit documents
              </Button>
              <Button variant="soft" onClick={() => setReceiptOpen(true)}>
                See privacy receipt
              </Button>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-xs text-slate-500 md:flex-row md:items-center md:justify-between">
          <span>PF Ready is an independent tool, not affiliated with EPFO, UIDAI or the Income Tax Department. Always confirm on the official portal.</span>
          <span className="font-mono">rules {rulesVersion}</span>
        </div>
      </footer>

      <ReceiptDrawer open={receiptOpen} onClose={() => setReceiptOpen(false)} />
    </div>
  )
}

function NanoPill({ status, progress, hasFirebase, online }: { status: NanoStatus; progress: number | null; hasFirebase: boolean; online: boolean }) {
  const ready = status === 'available' && hasFirebase
  const text =
    progress !== null
      ? status === 'available'
        ? 'Loading on-device AI…'
        : `Downloading Gemini Nano ${Math.round(progress * 100)}%`
      : ready
        ? 'On-device AI ready'
        : status === 'downloadable' || status === 'downloading'
          ? 'On-device AI: download on start'
          : 'On-device AI off · type fields'
  return (
    <div className="hidden items-center gap-2 md:flex">
      {!online && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">Offline</span>}
      <span
        className={cx(
          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset',
          ready ? 'bg-indigo-50 text-indigo-700 ring-indigo-200' : 'bg-slate-50 text-slate-500 ring-slate-200',
        )}
      >
        <span className={cx('size-1.5 rounded-full', ready ? 'bg-indigo-500' : 'bg-slate-400')} />
        {text}
      </span>
    </div>
  )
}

function Steps({ current }: { current: 1 | 2 }) {
  const items = ['Add documents', 'See result & fix plan']
  return (
    <ol className="flex items-center gap-3 text-sm">
      {items.map((t, i) => (
        <li key={t} className="flex items-center gap-3">
          <span className={cx('flex size-7 items-center justify-center rounded-full text-xs font-bold', i + 1 <= current ? 'bg-indigo-700 text-white' : 'bg-slate-200 text-slate-500')}>{i + 1}</span>
          <span className={cx('font-semibold', i + 1 === current ? 'text-slate-900' : 'text-slate-400')}>{t}</span>
          {i < items.length - 1 && <span className="h-px w-10 bg-slate-300" />}
        </li>
      ))}
    </ol>
  )
}

function Segment({ label, value, options, onChange, disabled }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <fieldset disabled={disabled} className={cx(disabled && 'opacity-40')}>
      <legend className="text-sm font-semibold text-slate-700">{label}</legend>
      <div className="mt-2 inline-flex flex-wrap rounded-xl bg-slate-100 p-1">
        {options.map(([v, t]) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            aria-pressed={value === v}
            className={cx('rounded-lg px-3 py-1.5 text-sm font-semibold transition', value === v ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-800')}
          >
            {t}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function SampleBar({ onPersona }: { onPersona: (p: Persona) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Try a sample</span>
      {PERSONAS.map((p) => (
        <button
          key={p.id}
          onClick={() => onPersona(p)}
          title={p.story}
          className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-indigo-50 hover:text-indigo-700 hover:ring-indigo-200"
        >
          {p.label}
        </button>
      ))}
    </div>
  )
}

function Start({ onBegin, onPersona }: { onBegin: () => void; onPersona: (p: Persona) => void }) {
  const preview = useMemo(
    () => [
      ['Name', 'ok', 'ok', 'ok', 'ok'],
      ['Date of birth', 'ok', 'ok', 'na', 'block'],
      ['Bank account', 'na', 'na', 'ok', 'ok'],
    ],
    [],
  )
  return (
    <section className="relative pt-12 md:pt-20">
      <div className="dot-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div className="grid items-center gap-12 md:grid-cols-[1.2fr_1fr]">
        <div className="rise">
          <span className="inline-flex items-center gap-2 rounded-full bg-saffron-soft px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
            <span className="size-1.5 rounded-full bg-saffron" /> About 1 in 5 PF claims are still rejected
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.06] tracking-tight text-slate-900 md:text-[52px]">
            Check your PF claim <span className="text-indigo-700">before EPFO rejects it.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
            Most rejections are tiny mismatches — a swapped date, an initial, a bank name. PF Ready compares your Aadhaar, PAN, bank and UAN in 30 seconds and tells you exactly what to fix first.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button onClick={onBegin} className="px-6 py-3 text-base">
              Start free check <ArrowRight />
            </Button>
            <Button variant="soft" onClick={() => onPersona(PERSONAS[1])} className="px-5 py-3 text-base">
              See a sample
            </Button>
          </div>
          <ul className="mt-8 grid gap-3 text-sm text-slate-700 sm:grid-cols-3">
            <Trust icon={<LockIcon />} title="Stays on this laptop" text="Gemini Nano reads documents in your browser." />
            <Trust icon={<GearIcon />} title="Rules, not guesses" text="Every match is decided by fixed code." />
            <Trust icon={<CloudIcon />} title="Plan in your language" text="English · தமிழ் · हिन्दी" />
          </ul>
        </div>

        <Card className="rise relative overflow-hidden p-0">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Sample result</span>
            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">Not ready</span>
          </div>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-5 py-2">Field</th>
                <th className="px-2 py-2">Aadhaar</th>
                <th className="px-2 py-2">PAN</th>
                <th className="px-2 py-2">Bank</th>
                <th className="px-2 py-2 text-indigo-600">EPFO</th>
              </tr>
            </thead>
            <tbody>
              {preview.map(([label, ...cells]) => (
                <tr key={label} className="border-t border-slate-100">
                  <td className="px-5 py-3 font-semibold text-slate-700">{label}</td>
                  {cells.map((c, i) => (
                    <td key={i} className="px-2 py-3">
                      <Dot s={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="m-4 rounded-xl bg-rose-50 p-4 ring-1 ring-rose-100">
            <div className="text-sm font-bold text-rose-800">Day and month are swapped</div>
            <div className="mt-1 text-xs leading-relaxed text-rose-700">Aadhaar 12-03 · EPFO 03-12. Fix this first, or the claim will be returned.</div>
          </div>
          <div className="flex items-center gap-2 border-t border-slate-100 bg-emerald-50/60 px-5 py-3 text-xs font-semibold text-emerald-800">
            <span className="size-3.5">
              <LockIcon />
            </span>
            Personal data sent to cloud: 0 fields
          </div>
        </Card>
      </div>
    </section>
  )
}

function Dot({ s }: { s: string }) {
  if (s === 'na') return <span className="text-slate-300">—</span>
  return <span className={cx('inline-block size-2.5 rounded-full', s === 'ok' ? 'bg-emerald-500' : s === 'block' ? 'bg-rose-500' : 'bg-amber-500')} aria-label={s} />
}

function Trust({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 size-8 shrink-0 rounded-lg bg-indigo-50 p-1.5 text-indigo-700">{icon}</span>
      <span>
        <span className="block font-semibold text-slate-900">{title}</span>
        <span className="text-xs text-slate-500">{text}</span>
      </span>
    </li>
  )
}
