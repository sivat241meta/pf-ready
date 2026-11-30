import { useEffect, useRef, useState } from 'react'
import { createModels, extractDoc, nanoStatus, summarize, translateSteps, warmUpDevice, type Models, type NanoStatus } from './lib/ai'
import { initFirebase, logCheck } from './lib/firebase'
import { FIX_EN, type FixStep, type Lang } from './lib/fixplan'
import { toJpeg } from './lib/image'
import { counts, getSteps, logStep, resetReceipt } from './lib/receipt'
import { cloudPayload, evaluate } from './lib/rules'
import { PERSONAS, personUrl, specimenUrl, type Persona } from './lib/samples'
import { markNet } from './lib/netwatch'
import type { Answer, Answers, CheckResult, DocEntry, DocFields, DocKind, Source } from './lib/types'
import { DocCard } from './components/DocCard'
import { FixPlan } from './components/FixPlan'
import { Landing } from './components/Landing'
import { MatchGrid, Verdict } from './components/Results'
import { ReceiptButton, ReceiptDrawer } from './components/Receipt'
import { NetSection, ProofCard } from './components/Proof'
import { Letter } from './components/Letter'
import { scanDoc, warmUpScanner } from './lib/ocr'
import { BackToTop, ScrollProgress } from './components/motion'
import { BankIcon, Button, Card, CardIcon, CheckIcon, IdIcon, UserIcon, LaptopIcon, LockIcon, Logo, PhoneIcon, PrintIcon, ShareIcon, cx } from './components/ui'

type Stage = 'start' | 'docs' | 'result'
const KINDS: DocKind[] = ['aadhaar', 'pan', 'bank', 'uan']
const REPO = 'https://github.com/sivat241meta/pf-ready'

export default function App() {
  const [stage, setStageState] = useState<Stage>('start')
  const [models, setModels] = useState<Models | null>(null)
  const [nano, setNanoState] = useState<NanoStatus>('unsupported')
  const [nanoKnown, setNanoKnown] = useState(false)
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
  const [photoBytes, setPhotoBytes] = useState<Partial<Record<DocKind, number>>>({})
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

  const setStage = (s: Stage) => {
    setStageState(s)
    scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  useEffect(() => {
    initFirebase().then((h) => {
      if (!h) return
      setModels(createModels(h.ai, h.cloudModel))
      setRulesVersion(h.rulesVersion)
    })
    // Some browsers never answer the availability question: give up after 3 s and show the typing notice.
    Promise.race([nanoStatus(), new Promise<NanoStatus>((r) => setTimeout(() => r('unavailable'), 3000))]).then((n) => {
      setNano(n)
      setNanoKnown(true)
      if (n !== 'available') warmUpScanner()
    })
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
    markNet()
    setPhotoBytes({})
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
      setPhotoBytes((p) => ({ ...p, [kind]: Math.round(img.base64.length * 0.75) }))
      // Gemini Nano first; where this browser has none (iPhone, Android, Safari), the on-device text scanner.
      let r = nanoRef.current === 'available' && models ? await extractDoc(models, kind, img) : null
      if (!r || r.source === 'manual') r = await scanDoc(kind, blob)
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
    markNet()
    setPhotoBytes({})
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
    logStep({ step: `Compare ${Object.keys(docs).length} documents · ${r.findings.length} finding${r.findings.length === 1 ? '' : 's'}`, source: 'code', ms: 1, sentToCloud: 0 })
    setResult(r)
    setSummary({ text: '', source: 'code' })
    setStage('result')
    setLang('en')
    const codes = cloudPayload(r)
    setPlan({ steps: codes.map((c) => FIX_EN[c]), source: 'code', offline: false, loading: false })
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

  async function sharePlan() {
    // Only the generic steps are shared: no names, numbers or dates.
    const text = ['My PF claim fix plan (PF Ready)', ...plan.steps.map((s, i) => `${i + 1}. ${s.title}`), location.origin].join('\n')
    try {
      if (navigator.share) await navigator.share({ title: 'PF Ready fix plan', text })
      else await navigator.clipboard.writeText(text)
    } catch {
      /* user cancelled */
    }
  }

  const haveCore = !!docs.aadhaar && !!docs.uan
  const anyBusy = Object.values(busy).some(Boolean)
  const filled = KINDS.filter((k) => docs[k]).length

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button onClick={() => setStage('start')} aria-label="PF Ready home" className="shrink-0">
            <Logo />
          </button>
          {stage === 'start' && (
            <nav className="hidden items-center gap-1 text-sm font-medium text-zinc-600 lg:flex">
              <a href="#how" className="rounded-md px-3 py-2 hover:bg-zinc-100 hover:text-zinc-900">How it works</a>
              <a href="#privacy" className="rounded-md px-3 py-2 hover:bg-zinc-100 hover:text-zinc-900">Privacy</a>
              <a href="#samples" className="rounded-md px-3 py-2 hover:bg-zinc-100 hover:text-zinc-900">Samples</a>
              <a href={REPO} target="_blank" rel="noreferrer" className="rounded-md px-3 py-2 hover:bg-zinc-100 hover:text-zinc-900">Code</a>
            </nav>
          )}
          <div className="flex items-center gap-2">
            <NanoPill status={nano} progress={progress} hasFirebase={!!models} online={online} />
            <ReceiptButton onClick={() => setReceiptOpen(true)} />
            {stage === 'start' && (
              <div className="hidden md:block">
                <Button onClick={begin} arrow>
                  Start free check
                </Button>
              </div>
            )}
          </div>
        </div>
        <ScrollProgress />
        {progress !== null && (
          <div className="h-0.5 w-full bg-emerald-100">
            <div className="h-full bg-gradient-to-r from-emerald-500 to-blue-500 transition-all" style={{ width: `${Math.max(6, Math.round(progress * 100))}%` }} />
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 sm:px-6 md:pb-20">
        {stage === 'start' && <Landing onBegin={begin} onPersona={loadPersona} />}

        {stage === 'docs' && (
          <section className="relative pt-8 md:pt-10">
            <div className="wash-hero pointer-events-none absolute -top-px left-1/2 -z-10 h-[460px] w-screen -translate-x-1/2 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]" />
            <Steps current={1} />
            <div className="mt-6">
              <h1 className="display text-[30px] leading-tight text-zinc-900 md:text-[40px]">
                Add your <span className="grad-text">documents</span>
              </h1>
              <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-zinc-600">
                Add a photo of each document, then check every field: you can correct anything.
              </p>
            </div>
            <NeedList docs={docs} />
            <DeviceNotice status={nano} known={nanoKnown} hasFirebase={!!models} progress={progress} />
            <SampleBar onPersona={loadPersona} />

            <div className="mt-6 grid gap-4 md:grid-cols-2 md:gap-5">
              {KINDS.map((k) => (
                <DocCard
                  key={k}
                  kind={k}
                  entry={docs[k]}
                  preview={previews[k]}
                  busy={!!busy[k]}
                  canRead
                  engine={nano === 'available' && models ? 'nano' : 'scanner'}
                  all={docs}
                  onFile={(f) => readImage(k, f)}
                  onChange={(fields: DocFields) => setDocs((d) => ({ ...d, [k]: { kind: k, fields, source: d[k]?.source === 'on_device' ? 'on_device' : 'manual', ms: d[k]?.ms ?? 0 } }))}
                />
              ))}
            </div>

            <Card className="rise mt-5 p-5 md:p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <h3 className="display text-lg text-zinc-900">Two quick questions</h3>
                <span className="text-[11px] text-zinc-500">These come from your employer's records, not your documents.</span>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <Segment
                  label="What are you claiming?"
                  hint="Final settlement needs an exit date."
                  icon={<CardIcon />}
                  value={answers.claimType}
                  options={[
                    ['final', 'Final settlement'],
                    ['advance', 'Advance'],
                  ]}
                  onChange={(v) => setAnswers((a) => ({ ...a, claimType: v as Answers['claimType'] }))}
                />
                <Segment
                  label="Has your employer marked your exit date?"
                  hint="Shown under Service History on the member portal."
                  icon={<UserIcon />}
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
                  hint="Shown under Manage → KYC on the member portal."
                  icon={<BankIcon />}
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

            <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 px-4 pt-3 backdrop-blur md:static md:mt-6 md:border-0 md:bg-transparent md:p-0">
              <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
                <span className="text-sm text-zinc-500">
                  <b className="text-zinc-900">{filled}</b>/4 documents
                </span>
                <Button onClick={runCheck} disabled={!haveCore || anyBusy} arrow={!anyBusy} className="flex-1 px-6 py-3.5 text-base sm:flex-none">
                  {anyBusy ? 'Reading…' : haveCore ? 'Check my claim' : 'Add Aadhaar + UAN'}
                </Button>
              </div>
            </div>
          </section>
        )}

        {stage === 'result' && result && (
          <section className="relative space-y-5 pt-8 md:pt-10">
            <div className="wash-hero pointer-events-none absolute -top-px left-1/2 -z-10 h-[460px] w-screen -translate-x-1/2 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]" />
            <Steps current={2} />
            <Verdict result={result} summary={summary.text} summarySource={summary.source} />
            <ProofCard
              docs={docs}
              photos={{ count: Object.keys(photoBytes).length, bytes: Object.values(photoBytes).reduce((a, b) => a + (b ?? 0), 0) }}
              onOpen={() => setReceiptOpen(true)}
            />
            {plan.steps.length > 0 && (
              <FixPlan findings={result.findings} steps={plan.steps} lang={lang} langSource={plan.source} loading={plan.loading} offlineNote={plan.offline} onLang={changeLang} />
            )}
            <Letter key={result.findings.map((f) => f.code).join(',') + started.current} codes={cloudPayload(result)} docs={docs} models={models} />
            <MatchGrid result={result} />
            <div className="no-print flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <Button variant="ghost" onClick={() => setStage('docs')}>
                ← Edit documents
              </Button>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <Button variant="outline" onClick={() => print()}>
                  <span className="size-4">
                    <PrintIcon />
                  </span>
                  Save as PDF
                </Button>
                <Button variant="outline" onClick={sharePlan}>
                  <span className="size-4">
                    <ShareIcon />
                  </span>
                  Share plan
                </Button>
                <Button variant="dark" onClick={() => setReceiptOpen(true)} className="col-span-2">
                  <span className="size-4">
                    <LockIcon />
                  </span>
                  Privacy receipt
                </Button>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-zinc-50">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs text-zinc-500 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Logo />
          </div>
          <span className="max-w-xl leading-relaxed">
            An independent tool, not affiliated with EPFO, UIDAI or the Income Tax Department. Always confirm on the official portal. All sample people and documents are fictional; photos are AI-generated with Gemini. The Android robot is reproduced from work created and shared by Google (CC BY 3.0).
          </span>
          <div className="flex items-center gap-4">
            <a href={REPO} target="_blank" rel="noreferrer" className="font-semibold text-zinc-700 hover:text-zinc-900">
              Code · Apache-2.0
            </a>
            <span className="font-mono">rules {rulesVersion}</span>
          </div>
        </div>
      </footer>

      {stage === 'start' && <BackToTop />}
      <ReceiptDrawer open={receiptOpen} onClose={() => setReceiptOpen(false)}>
        <NetSection docs={docs} />
      </ReceiptDrawer>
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
          : 'No on-device AI · type fields'
  return (
    <div className="hidden items-center gap-2 xl:flex">
      {!online && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">Offline</span>}
      <span
        className={cx(
          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset',
          ready ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-zinc-50 text-zinc-500 ring-zinc-200',
        )}
      >
        <span className={cx('size-1.5 rounded-full', ready ? 'bg-emerald-500' : 'bg-zinc-400', progress !== null && 'pulse-dot')} />
        {text}
      </span>
    </div>
  )
}

/** Tells the user, in plain words, what this device can do. */
function DeviceNotice({ status, known, hasFirebase, progress }: { status: NanoStatus; known: boolean; hasFirebase: boolean; progress: number | null }) {
  if (!known) {
    // Same size as the real notice, so nothing jumps when Chrome answers.
    return <div className="mt-5 h-[50px] animate-pulse rounded-xl bg-zinc-100" aria-hidden />
  }
  if (progress !== null) {
    return (
      <Notice tone="emerald" icon={<LaptopIcon />}>
        <b>Getting on-device AI ready…</b> The first time can take a little while. You can start typing meanwhile.
      </Notice>
    )
  }
  if (status === 'available' && hasFirebase) {
    return (
      <Notice tone="emerald" icon={<LockIcon />}>
        <b>Gemini Nano is ready on this device.</b> Add a photo and it is read right here. Nothing is uploaded.
      </Notice>
    )
  }
  if (status === 'downloadable' || status === 'downloading') {
    return (
      <Notice tone="emerald" icon={<LaptopIcon />}>
        <b>On-device AI downloads once</b> when you add the first photo. After that it works offline.
      </Notice>
    )
  }
  return (
    <Notice tone="emerald" icon={<PhoneIcon />}>
      <b>Photos are read right here by a text scanner.</b> This browser has no Gemini Nano yet, so PF Ready uses a scanner that runs on your phone. Nothing is uploaded. Check each field after it fills.
    </Notice>
  )
}

const NEED: { kind: DocKind; title: string; need: 'Required' | 'Recommended'; tip: string; icon: React.ReactNode; tone: string }[] = [
  { kind: 'aadhaar', title: 'Aadhaar', need: 'Required', tip: 'Front side. A masked Aadhaar is fine.', icon: <IdIcon />, tone: 'bg-emerald-600' },
  { kind: 'uan', title: 'UAN profile', need: 'Required', tip: 'Screenshot of Profile and KYC on the EPFO member portal.', icon: <UserIcon />, tone: 'bg-amber-500' },
  { kind: 'pan', title: 'PAN card', need: 'Recommended', tip: 'Front side.', icon: <CardIcon />, tone: 'bg-blue-600' },
  { kind: 'bank', title: 'Bank passbook', need: 'Recommended', tip: 'First page, or a cancelled cheque.', icon: <BankIcon />, tone: 'bg-teal-600' },
]

/** What the check needs, what is optional, where to get it, and what is already added. */
function NeedList({ docs }: { docs: Partial<Record<DocKind, DocEntry>> }) {
  const done = NEED.filter((n) => docs[n.kind]).length
  return (
    <div className="mt-5 rounded-2xl bg-white p-4 ring-1 ring-zinc-200 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="display text-base text-zinc-900">What you need</h2>
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500">
          <span className="h-1.5 w-24 overflow-hidden rounded-full bg-zinc-100">
            <span className="block h-full rounded-full bg-gradient-to-r from-saffron via-emerald-600 to-blue-600 transition-all duration-500" style={{ width: `${(done / NEED.length) * 100}%` }} />
          </span>
          {done} of {NEED.length} added
        </div>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {NEED.map((n) => {
          const ok = !!docs[n.kind]
          return (
            <a
              key={n.kind}
              href={`#doc-${n.kind}`}
              className={cx('flex items-start gap-3 rounded-xl p-3 ring-1 transition hover:-translate-y-0.5', ok ? 'bg-emerald-50/60 ring-emerald-200' : 'bg-zinc-50 ring-zinc-200 hover:ring-zinc-300')}
            >
              <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-lg p-2 text-white', n.tone)}>{n.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="whitespace-nowrap text-sm font-semibold text-zinc-900">{n.title}</span>
                  <span className={cx('rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide', n.need === 'Required' ? 'bg-rose-50 text-rose-700' : 'bg-zinc-200/70 text-zinc-600')}>{n.need}</span>
                </span>
                <span className="mt-0.5 block text-[12px] leading-snug text-zinc-500">{n.tip}</span>
              </span>
              <span className={cx('mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full p-[3px]', ok ? 'bg-emerald-600 text-white' : 'ring-2 ring-zinc-300')}>{ok && <CheckIcon />}</span>
            </a>
          )
        })}
      </div>
    </div>
  )
}

function Notice({ tone, icon, children }: { tone: 'emerald' | 'amber'; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div
      className={cx(
        'mt-5 flex items-start gap-3 rounded-xl px-4 py-3 text-[14px] leading-relaxed ring-1',
        tone === 'emerald' ? 'bg-emerald-50/70 text-emerald-900 ring-emerald-200' : 'bg-amber-50 text-amber-900 ring-amber-200',
      )}
    >
      <span className={cx('mt-0.5 size-5 shrink-0', tone === 'emerald' ? 'text-emerald-600' : 'text-amber-600')}>{icon}</span>
      <span>{children}</span>
    </div>
  )
}

function Steps({ current }: { current: 1 | 2 }) {
  const items = ['Add documents', 'Result & fix plan']
  return (
    <ol className="flex items-center gap-2 text-sm sm:gap-3">
      {items.map((t, i) => (
        <li key={t} className="flex items-center gap-2 sm:gap-3">
          <span className={cx('flex size-7 items-center justify-center rounded-full text-xs font-bold', i + 1 <= current ? 'bg-brand text-white' : 'bg-zinc-200 text-zinc-500')}>{i + 1}</span>
          <span className={cx('font-semibold', i + 1 === current ? 'text-zinc-900' : 'text-zinc-400')}>{t}</span>
          {i < items.length - 1 && <span className="h-px w-6 bg-zinc-300 sm:w-10" />}
        </li>
      ))}
    </ol>
  )
}

function Segment({ label, value, options, onChange, disabled, icon, hint }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void; disabled?: boolean; icon?: React.ReactNode; hint?: string }) {
  return (
    <fieldset disabled={disabled} className={cx('min-w-0 rounded-xl bg-zinc-50/80 p-3.5 ring-1 ring-zinc-200', disabled && 'opacity-40')}>
      <legend className="sr-only">{label}</legend>
      <div className="flex items-start gap-2.5">
        {icon && <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white p-1.5 text-emerald-700 ring-1 ring-zinc-200">{icon}</span>}
        <div>
          <div className="text-sm font-semibold text-zinc-800">{label}</div>
          {hint && <div className="text-[11px] leading-snug text-zinc-500">{hint}</div>}
        </div>
      </div>
      <div className="mt-3 grid auto-cols-fr grid-flow-col rounded-lg bg-white p-1 ring-1 ring-zinc-200">
        {options.map(([v, t]) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            aria-pressed={value === v}
            className={cx('rounded-md px-2 py-2 text-sm font-semibold transition', value === v ? 'bg-emerald-600 text-white shadow-sm' : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800')}
          >
            {t}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

const SAMPLE_TAG: Record<Persona['id'], [string, string]> = {
  A: ['All match', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
  D: ['All match', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
  B: ['1 problem', 'bg-rose-50 text-rose-700 ring-rose-200'],
  C: ['3 problems', 'bg-amber-50 text-amber-800 ring-amber-200'],
  E: ['3 problems', 'bg-rose-50 text-rose-700 ring-rose-200'],
}

/** Sample workers as photo cards: who they are and whether their records match. */
function SampleBar({ onPersona }: { onPersona: (p: Persona) => void }) {
  const order = (['A', 'D', 'B', 'C', 'E'] as const).map((id) => PERSONAS.find((p) => p.id === id)!)
  return (
    <div className="mt-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Or try a sample worker</span>
        <span className="hidden text-[11px] text-zinc-400 sm:block">Fictional people · SPECIMEN documents</span>
      </div>
      <div className="-mx-1 mt-1 flex gap-2 overflow-x-auto px-1 pb-3 pt-2 [scrollbar-width:none] lg:grid lg:grid-cols-5 lg:overflow-visible">
        {order.map((p) => {
          const [name, short] = p.label.split(' — ')
          const [tag, tone] = SAMPLE_TAG[p.id]
          return (
            <button
              key={p.id}
              onClick={() => onPersona(p)}
              title={p.story}
              className="group flex min-w-[210px] shrink-0 items-center gap-2.5 rounded-xl bg-white p-2.5 text-left ring-1 ring-zinc-200 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-emerald-300 lg:min-w-0"
            >
              <img src={personUrl(p.id)} alt="" className="size-10 shrink-0 rounded-lg object-cover" />
              <span className="min-w-0">
                <span className="block text-[13px] font-bold text-zinc-900">{name}</span>
                <span className="block text-[11px] leading-snug text-zinc-500">{short}</span>
                <span className={cx('mt-1 inline-block rounded px-1.5 py-px text-[10px] font-bold ring-1 ring-inset', tone)}>{tag}</span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
