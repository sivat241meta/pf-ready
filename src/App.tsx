import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
import { I18n, LANG_CLASS, UI_LANGS, loadUiLang, plural, saveUiLang, translate, type Key, type T, type UiLang } from './lib/i18n'
import { BankIcon, Button, Card, CardIcon, CheckIcon, ArrowUpRightIcon, CodeIcon, CpuIcon, CrossIcon, IdIcon, UserIcon, LaptopIcon, LockIcon, Logo, MenuIcon, PeopleIcon, PhoneIcon, PrintIcon, ResetIcon, ShareIcon, ShieldIcon, SparkIcon, WifiOffIcon, cx } from './components/ui'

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
  // Help-desk mode: a new session id remounts the document cards, so no typed draft survives a clear.
  const [session, setSession] = useState(0)
  const [toast, setToast] = useState('')
  const started = useRef(0)
  // Interface language for the documents and result screens (the landing page stays English).
  const [uiLang, setUiLangState] = useState<UiLang>(loadUiLang)
  const shownLang: UiLang = stage === 'start' ? 'en' : uiLang
  const t = useCallback<T>((k, v) => translate(shownLang, k, v), [shownLang])
  const i18n = useMemo(() => ({ lang: shownLang, t }), [shownLang, t])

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

  // Start Gemini Nano as soon as the documents page opens, so the first photo is read in ~2 s, not ~15 s.
  // On device only; nothing is sent anywhere. Runs once per page load (warmUpDevice is idempotent).
  useEffect(() => {
    if (stage !== 'docs' || !nanoKnown || !models) return
    if (nanoRef.current === 'available') void prepareDevice()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, nanoKnown, models])

  async function begin() {
    resetReceipt()
    markNet()
    setPhotoBytes({})
    started.current = performance.now()
    setStage('docs')
    // Must follow a user gesture: may trigger the one-time Gemini Nano download, or load it into memory.
    await prepareDevice()
  }

  const deviceReady = useRef(false)
  async function prepareDevice() {
    if (!models || nanoRef.current === 'unavailable' || nanoRef.current === 'unsupported') return
    if (deviceReady.current) return warmUpDevice(models)
    setProgress(0)
    await warmUpDevice(models, (p) => setProgress(p))
    setProgress(null)
    setNano(await nanoStatus())
    deviceReady.current = nanoRef.current === 'available'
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
    // Tamil or Hindi screens: load the plan in that language too (cloud, issue codes only).
    if (uiLang !== 'en') void changeLang(uiLang, r)
    const s = await summarize(models, codes, r.ready)
    setSummary(s)
    const c = counts(getSteps())
    logCheck({ issues: codes, onDeviceSteps: c.onDevice, cloudSteps: c.cloud, manualSteps: c.manual, durationMs: Math.round(performance.now() - started.current) })
  }

  async function changeLang(l: Lang, forResult: CheckResult | null = result) {
    setLang(l)
    if (!forResult) return
    const codes = cloudPayload(forResult)
    if (l === 'en') return setPlan({ steps: codes.map((c) => FIX_EN[c]), source: 'code', offline: false, loading: false })
    setPlan((p) => ({ ...p, loading: true }))
    const t = await translateSteps(models, codes, l)
    if (t) setPlan({ steps: t.steps, source: t.source, offline: false, loading: false })
    else setPlan({ steps: codes.map((c) => FIX_EN[c]), source: 'code', offline: !navigator.onLine || !models, loading: false })
  }

  function setUiLang(l: UiLang) {
    setUiLangState(l)
    saveUiLang(l)
    if (stage === 'result' && result) void changeLang(l)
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

  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('')
  useEffect(() => {
    if (stage !== 'start') return
    const ids = NAV.filter((n) => !n.external).map((n) => n.href.slice(1))
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (vis) setActiveSection(vis.target.id)
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.25, 0.5] },
    )
    const t = setTimeout(() => ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el) }), 300)
    const top = () => scrollY < 300 && setActiveSection('')
    addEventListener('scroll', top, { passive: true })
    return () => { clearTimeout(t); io.disconnect(); removeEventListener('scroll', top) }
  }, [stage])

  /** Help desks and cyber cafés: wipe everything about this worker before the next one sits down. */
  function clearForNextWorker() {
    Object.values(previews).forEach((u) => u && URL.revokeObjectURL(u))
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
    setPreviews({})
    setDocs({})
    setPhotoBytes({})
    setAnswers({ claimType: 'final', exitMarked: 'unknown', bankKycApproved: 'unknown' })
    setResult(null)
    setSummary({ text: '', source: 'code' })
    setLang('en')
    setPlan({ steps: [], source: 'code', offline: false, loading: false })
    setReceiptOpen(false)
    resetReceipt()
    markNet()
    started.current = performance.now()
    setSession((n) => n + 1)
    setStage('docs')
    setToast(t('nw.done'))
  }
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(''), 4500)
    return () => clearTimeout(id)
  }, [toast])

  const haveCore = !!docs.aadhaar && !!docs.uan
  const anyBusy = Object.values(busy).some(Boolean)
  const filled = KINDS.filter((k) => docs[k]).length

  return (
    <I18n.Provider value={i18n}>
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/90 backdrop-blur-xl">
        {/* Tiranga accent */}
        <div className="h-[2px] w-full bg-[linear-gradient(90deg,#ff9933,#ffc58a_30%,#efece4_50%,#9ed18f_70%,#138808)]" aria-hidden />
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <button onClick={() => setStage('start')} aria-label="PF Ready home" className="flex min-h-10 shrink-0 items-center rounded-lg transition hover:opacity-90">
            <Logo />
          </button>
          {stage === 'start' && <SiteNav active={activeSection} />}
          <div className="flex items-center gap-2">
            {stage !== 'start' && <LangSwitch value={uiLang} onChange={setUiLang} />}
            <div className="flex items-stretch divide-x divide-zinc-200/80 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(11,16,36,.04),0_6px_16px_-10px_rgba(11,16,36,.18)]">
              <NanoPill status={nano} progress={progress} hasFirebase={!!models} online={online} t={t} />
              <ReceiptButton onClick={() => setReceiptOpen(true)} />
            </div>
            {stage === 'start' && (
              <div className="hidden whitespace-nowrap md:block">
                <Button onClick={begin} arrow>
                  Start free check
                </Button>
              </div>
            )}
            {stage === 'start' && (
              <button
                onClick={() => setMenuOpen((o) => !o)}
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={menuOpen}
                className="flex size-10 items-center justify-center rounded-xl bg-white p-2.5 text-zinc-700 ring-1 ring-zinc-200 transition hover:bg-zinc-50 lg:hidden"
              >
                {menuOpen ? <CrossIcon /> : <MenuIcon />}
              </button>
            )}
          </div>
        </div>
        {stage === 'start' && menuOpen && (
          <div className="border-t border-zinc-100 bg-white/95 px-4 pb-4 pt-2 backdrop-blur-xl lg:hidden">
            <div className="grid gap-1">
              {NAV.map((n) => (
                <a
                  key={n.href}
                  href={n.href}
                  {...(n.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-semibold text-zinc-800 hover:bg-zinc-50"
                >
                  <span className={cx('flex size-9 items-center justify-center rounded-lg p-2', n.tone)}>{n.icon}</span>
                  <span className="flex-1">{n.label}</span>
                  <span className="text-xs font-medium text-zinc-400">{n.hint}</span>
                </a>
              ))}
            </div>
            <Button onClick={() => { setMenuOpen(false); begin() }} arrow className="mt-3 w-full justify-center">
              Start free check
            </Button>
          </div>
        )}
        <ScrollProgress />
        {progress !== null && (
          <div className="h-0.5 w-full bg-emerald-100">
            <div className="h-full bg-gradient-to-r from-emerald-500 to-blue-500 transition-all" style={{ width: `${Math.max(6, Math.round(progress * 100))}%` }} />
          </div>
        )}
      </header>

      <main lang={shownLang} className={cx("mx-auto w-full max-w-6xl flex-1 px-4 pb-28 sm:px-6 md:pb-20", LANG_CLASS[shownLang])}>
        {stage === 'start' && <Landing onBegin={begin} onPersona={loadPersona} />}

        {stage === 'docs' && (
          <section className="relative pt-8 md:pt-10">
            <div className="wash-hero pointer-events-none absolute -top-px left-1/2 -z-10 h-[460px] w-screen -translate-x-1/2 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]" />
            <Steps current={1} t={t} />
            <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="display text-[30px] leading-tight text-zinc-900 md:text-[40px]">
                  {t('docs.titleA')}
                  <span className="grad-text">{t('docs.titleB')}</span>
                </h1>
                <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-zinc-600">{t('docs.sub')}</p>
              </div>
              {(filled > 0 || Object.keys(previews).length > 0) && <NextWorker onClear={clearForNextWorker} disabled={anyBusy} t={t} />}
            </div>
            <NeedList docs={docs} t={t} />
            <DeviceNotice status={nano} known={nanoKnown} hasFirebase={!!models} progress={progress} t={t} />
            <SampleBar onPersona={loadPersona} t={t} />

            <div className="mt-6 grid gap-4 md:grid-cols-2 md:gap-5">
              {KINDS.map((k) => (
                <DocCard
                  key={`${k}-${session}`}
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
                <h3 className="display text-lg text-zinc-900">{t('q.title')}</h3>
                <span className="text-[11px] text-zinc-500">{t('q.note')}</span>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <Segment
                  label={t('q.claim')}
                  hint={t('q.claim.hint')}
                  icon={<CardIcon />}
                  value={answers.claimType}
                  options={[
                    ['final', t('q.final')],
                    ['advance', t('q.advance')],
                  ]}
                  onChange={(v) => setAnswers((a) => ({ ...a, claimType: v as Answers['claimType'] }))}
                />
                <Segment
                  label={t('q.exit')}
                  hint={t('q.exit.hint')}
                  icon={<UserIcon />}
                  value={answers.exitMarked}
                  disabled={answers.claimType !== 'final'}
                  options={[
                    ['yes', t('q.yes')],
                    ['no', t('q.no')],
                    ['unknown', t('q.unsure')],
                  ]}
                  onChange={(v) => setAnswers((a) => ({ ...a, exitMarked: v as Answer }))}
                />
                <Segment
                  label={t('q.kyc')}
                  hint={t('q.kyc.hint')}
                  icon={<BankIcon />}
                  value={answers.bankKycApproved}
                  options={[
                    ['yes', t('q.yes')],
                    ['no', t('q.no')],
                    ['unknown', t('q.unsure')],
                  ]}
                  onChange={(v) => setAnswers((a) => ({ ...a, bankKycApproved: v as Answer }))}
                />
              </div>
            </Card>

            <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 px-4 pt-3 backdrop-blur md:static md:mt-6 md:border-0 md:bg-transparent md:p-0">
              <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
                <span className="text-sm text-zinc-500">
                  <b className="text-zinc-900">{filled}</b>/4 {t('bar.docs')}
                </span>
                <Button onClick={runCheck} disabled={!haveCore || anyBusy} arrow={!anyBusy} className="flex-1 px-6 py-3.5 text-base sm:flex-none">
                  {anyBusy ? t('bar.reading') : haveCore ? t('bar.check') : t('bar.needCore')}
                </Button>
              </div>
            </div>
          </section>
        )}

        {stage === 'result' && result && (
          <section className="relative space-y-5 pt-8 md:pt-10">
            <div className="wash-hero pointer-events-none absolute -top-px left-1/2 -z-10 h-[460px] w-screen -translate-x-1/2 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]" />
            <Steps current={2} t={t} />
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
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Button variant="ghost" onClick={() => setStage('docs')}>
                  {t('a.edit')}
                </Button>
                <NextWorker onClear={clearForNextWorker} disabled={false} t={t} />
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <Button variant="outline" onClick={() => print()}>
                  <span className="size-4">
                    <PrintIcon />
                  </span>
                  {t('a.pdf')}
                </Button>
                <Button variant="outline" onClick={sharePlan}>
                  <span className="size-4">
                    <ShareIcon />
                  </span>
                  {t('a.share')}
                </Button>
                <Button variant="dark" onClick={() => setReceiptOpen(true)} className="col-span-2">
                  <span className="size-4">
                    <LockIcon />
                  </span>
                  {t('a.receipt')}
                </Button>
              </div>
            </div>
          </section>
        )}
      </main>

      {toast && (
        <div role="status" aria-live="polite" className="no-print fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-md items-center gap-3 rounded-xl bg-[#0b2a6f] px-4 py-3 text-sm font-medium text-white shadow-[0_18px_40px_-16px_rgba(11,16,36,.6)] md:bottom-8">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-emerald-500 p-1">
            <CheckIcon />
          </span>
          {toast}
        </div>
      )}

      <footer className="border-t border-zinc-200 bg-zinc-50">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs text-zinc-500 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Logo />
          </div>
          <span className="max-w-xl leading-relaxed">
            An independent tool, not affiliated with EPFO, UIDAI or the Income Tax Department. Always confirm on the official portal. All sample people and documents are fictional; photos are AI-generated with Gemini. The Android robot is reproduced from work created and shared by Google (CC BY 3.0).
          </span>
          <div className="flex items-center gap-4">
            <a href={REPO} target="_blank" rel="noreferrer" className="-my-2 inline-flex min-h-10 items-center font-semibold text-zinc-700 hover:text-zinc-900">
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
    </I18n.Provider>
  )
}

/** English · தமிழ் · हिन्दी for the documents and result screens. A segmented control on wide screens, a select on phones. */
function LangSwitch({ value, onChange }: { value: UiLang; onChange: (l: UiLang) => void }) {
  return (
    <>
      <div role="radiogroup" aria-label="Language" className="hidden rounded-lg bg-zinc-100 p-0.5 sm:flex">
        {UI_LANGS.map((l) => (
          <button
            key={l.id}
            role="radio"
            aria-checked={value === l.id}
            onClick={() => onChange(l.id)}
            className={cx(
              'rounded-md px-2.5 py-1 text-[12px] font-semibold transition',
              LANG_CLASS[l.id],
              value === l.id ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-zinc-200' : 'text-zinc-500 hover:text-zinc-800',
            )}
          >
            {l.label}
          </button>
        ))}
      </div>
      <label className="relative sm:hidden">
        <span className="sr-only">Language</span>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as UiLang)}
          className="h-10 appearance-none rounded-lg bg-zinc-100 py-2 pl-2.5 pr-6 text-[13px] font-semibold text-zinc-800 ring-1 ring-inset ring-zinc-200"
        >
          {UI_LANGS.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-zinc-500">▾</span>
      </label>
    </>
  )
}

const NAV: { href: string; label: string; hint: string; icon: React.ReactNode; tone: string; external?: boolean }[] = [
  { href: '#how', label: 'How it works', hint: '4 steps', icon: <SparkIcon />, tone: 'bg-emerald-50 text-emerald-700' },
  { href: '#privacy', label: 'Privacy', hint: '0 data sent', icon: <ShieldIcon />, tone: 'bg-blue-50 text-blue-700' },
  { href: '#samples', label: 'Samples', hint: '5 workers', icon: <PeopleIcon />, tone: 'bg-amber-50 text-amber-700' },
  { href: REPO, label: 'Code', hint: 'GitHub', icon: <CodeIcon />, tone: 'bg-zinc-100 text-zinc-700', external: true },
]

/** Landing-page navigation: quiet text links; the section on screen gets a thin underline. */
function SiteNav({ active }: { active: string }) {
  return (
    <nav aria-label="Sections" className="hidden items-center gap-8 lg:flex">
      {NAV.map((n) => {
        const on = !n.external && active === n.href.slice(1)
        return (
          <a
            key={n.href}
            href={n.href}
            {...(n.external ? { target: '_blank', rel: 'noreferrer' } : {})}
            aria-current={on ? 'true' : undefined}
            className={cx(
              'group relative inline-flex items-center gap-1 whitespace-nowrap py-2 text-[14px] font-medium tracking-[-0.005em] transition-colors',
              on ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900',
            )}
          >
            {n.external ? 'GitHub' : n.label}
            {n.external && <span className="size-3 opacity-60 transition group-hover:translate-x-px group-hover:-translate-y-px group-hover:opacity-100"><ArrowUpRightIcon /></span>}
            <span
              className={cx(
                'absolute inset-x-0 -bottom-px h-[2px] origin-left rounded-full bg-emerald-600 transition-transform duration-300',
                on ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100 group-hover:bg-zinc-300',
              )}
              aria-hidden
            />
          </a>
        )
      })}
    </nav>
  )
}

/** Two-step "clear everything" (no browser dialog): the first tap arms it, the second clears. */
function NextWorker({ onClear, disabled, t }: { onClear: () => void; disabled: boolean; t: T }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const id = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(id)
  }, [armed])
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (!armed) return setArmed(true)
        setArmed(false)
        onClear()
      }}
      className={cx(
        'no-print inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold ring-1 ring-inset transition disabled:opacity-50',
        armed ? 'bg-rose-50 text-rose-700 ring-rose-300' : 'bg-white text-zinc-700 ring-zinc-200 hover:bg-zinc-50 hover:ring-zinc-300',
      )}
    >
      <span className={cx('size-4', armed ? 'text-rose-600' : 'text-zinc-500')}>
        <ResetIcon />
      </span>
      {armed ? t('nw.confirm') : t('nw.btn')}
    </button>
  )
}

function NanoPill({ status, progress, hasFirebase, online, t }: { status: NanoStatus; progress: number | null; hasFirebase: boolean; online: boolean; t: T }) {
  const ready = status === 'available' && hasFirebase
  const value =
    progress !== null
      ? status === 'available'
        ? t('pill.v.loading')
        : t('pill.v.downloading', { p: Math.round(progress * 100) })
      : ready
        ? t('pill.v.ready')
        : status === 'downloadable' || status === 'downloading'
          ? t('pill.v.dl')
          : t('pill.v.scanner')
  return (
    <div className="hidden items-stretch xl:flex">
      {!online && (
        <span className="flex items-center gap-2 bg-amber-50 px-3 text-[12px] font-semibold text-amber-800">
          <span className="size-3.5"><WifiOffIcon /></span>
          {t('pill.offline')}
        </span>
      )}
      <span className="flex items-center gap-2.5 whitespace-nowrap py-1.5 pl-2 pr-3.5" title={t('pill.ready')}>
        <span className={cx('relative flex size-8 items-center justify-center rounded-lg p-[7px] ring-1 ring-inset', ready ? 'bg-emerald-50 text-emerald-700 ring-emerald-100' : progress !== null ? 'bg-amber-50 text-amber-700 ring-amber-100' : 'bg-zinc-50 text-zinc-500 ring-zinc-200')}>
          <CpuIcon />
          <span className="absolute -right-0.5 -top-0.5 flex size-2.5">
            {(ready || progress !== null) && <span className={cx('absolute inline-flex size-full animate-ping rounded-full opacity-50', ready ? 'bg-emerald-400' : 'bg-amber-400')} />}
            <span className={cx('relative inline-flex size-2.5 rounded-full ring-2 ring-white', ready ? 'bg-emerald-500' : progress !== null ? 'bg-amber-400' : 'bg-zinc-300')} />
          </span>
        </span>
        <span className="leading-none">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.09em] text-zinc-400">{t('pill.label')}</span>
          <span className="mt-1 block text-[13px] font-semibold text-zinc-800">{value}</span>
        </span>
      </span>
    </div>
  )
}

/** Tells the user, in plain words, what this device can do. */
function DeviceNotice({ status, known, hasFirebase, progress, t }: { status: NanoStatus; known: boolean; hasFirebase: boolean; progress: number | null; t: T }) {
  if (!known) {
    // Same size as the real notice, so nothing jumps when Chrome answers.
    return <div className="mt-5 h-[50px] animate-pulse rounded-xl bg-zinc-100" aria-hidden />
  }
  if (progress !== null) {
    return (
      <Notice tone="emerald" icon={<LaptopIcon />}>
        <b>{t('n.loading.b')}</b> {t('n.loading')}
      </Notice>
    )
  }
  if (status === 'available' && hasFirebase) {
    return (
      <Notice tone="emerald" icon={<LockIcon />}>
        <b>{t('n.ready.b')}</b> {t('n.ready')}
      </Notice>
    )
  }
  if (status === 'downloadable' || status === 'downloading') {
    return (
      <Notice tone="emerald" icon={<LaptopIcon />}>
        <b>{t('n.download.b')}</b> {t('n.download')}
      </Notice>
    )
  }
  return (
    <Notice tone="emerald" icon={<PhoneIcon />}>
      <b>{t('n.scanner.b')}</b> {t('n.scanner')}
    </Notice>
  )
}

const NEED: { kind: DocKind; title: Key; need: 'required' | 'recommended'; tip: Key; icon: React.ReactNode; tone: string }[] = [
  { kind: 'aadhaar', title: 'doc.aadhaar', need: 'required', tip: 'need.tip.aadhaar', icon: <IdIcon />, tone: 'bg-emerald-600' },
  { kind: 'uan', title: 'doc.uan', need: 'required', tip: 'need.tip.uan', icon: <UserIcon />, tone: 'bg-amber-500' },
  { kind: 'pan', title: 'doc.pan', need: 'recommended', tip: 'need.tip.pan', icon: <CardIcon />, tone: 'bg-blue-600' },
  { kind: 'bank', title: 'doc.bank', need: 'recommended', tip: 'need.tip.bank', icon: <BankIcon />, tone: 'bg-teal-600' },
]

/** What the check needs, what is optional, where to get it, and what is already added. */
function NeedList({ docs, t }: { docs: Partial<Record<DocKind, DocEntry>>; t: T }) {
  const done = NEED.filter((n) => docs[n.kind]).length
  return (
    <div className="mt-5 rounded-2xl bg-white p-4 ring-1 ring-zinc-200 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="display text-base text-zinc-900">{t('need.title')}</h2>
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500">
          <span className="h-1.5 w-24 overflow-hidden rounded-full bg-zinc-100">
            <span className="block h-full rounded-full bg-gradient-to-r from-saffron via-emerald-600 to-blue-600 transition-all duration-500" style={{ width: `${(done / NEED.length) * 100}%` }} />
          </span>
          {t('need.added', { done, total: NEED.length })}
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
                  <span className="text-sm font-semibold text-zinc-900">{t(n.title)}</span>
                  <span className={cx('rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide', n.need === 'required' ? 'bg-rose-50 text-rose-700' : 'bg-zinc-200/70 text-zinc-600')}>
                    {t(n.need === 'required' ? 'need.required' : 'need.recommended')}
                  </span>
                </span>
                <span className="mt-0.5 block text-[12px] leading-snug text-zinc-500">{t(n.tip)}</span>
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

function Steps({ current, t }: { current: 1 | 2; t: T }) {
  const items = [t('steps.docs'), t('steps.result')]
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
            className={cx('min-h-10 rounded-md px-2 py-2 text-sm font-semibold transition', value === v ? 'bg-emerald-600 text-white shadow-sm' : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800')}
          >
            {t}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

const SAMPLE_TAG: Record<Persona['id'], [number, string]> = {
  A: [0, 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
  D: [0, 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
  B: [1, 'bg-rose-50 text-rose-700 ring-rose-200'],
  C: [3, 'bg-amber-50 text-amber-800 ring-amber-200'],
  E: [3, 'bg-rose-50 text-rose-700 ring-rose-200'],
}

/** Sample workers as photo cards: who they are and whether their records match. */
function SampleBar({ onPersona, t }: { onPersona: (p: Persona) => void; t: T }) {
  const order = (['A', 'D', 'B', 'C', 'E'] as const).map((id) => PERSONAS.find((p) => p.id === id)!)
  return (
    <div className="mt-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">{t('sample.title')}</span>
        <span className="hidden text-[11px] text-zinc-400 sm:block">{t('sample.note')}</span>
      </div>
      <div className="-mx-1 mt-1 flex gap-2 overflow-x-auto px-1 pb-3 pt-2 [scrollbar-width:none] lg:grid lg:grid-cols-5 lg:overflow-visible">
        {order.map((p) => {
          const [name] = p.label.split(' — ')
          const short = t(`persona.${p.id}` as Key)
          const [problems, tone] = SAMPLE_TAG[p.id]
          const tag = problems === 0 ? t('sample.allMatch') : t(plural(problems, 'sample.problems'), { n: problems })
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
