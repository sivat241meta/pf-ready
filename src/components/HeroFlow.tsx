import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { img } from '../lib/samples'
import { BankIcon, CalendarIcon, CardIcon, CheckIcon, CloudIcon, CrossIcon, GearIcon, IdIcon, LockIcon, SparkIcon, UserIcon, cx } from './ui'
import './HeroFlow.css'

/**
 * The hero's looping "how it works" scene, using Arun's specimen documents (fictional):
 * add photos → read on this device → fields → cross-check in code → fix plan (+ only issue codes cross to the cloud).
 */
const DUR = [2300, 2500, 2500, 2900, 3800]
const PILLS = [
  { label: 'Add photos', stages: [0] },
  { label: 'Read on device', stages: [1, 2] },
  { label: 'Cross-check', stages: [3] },
  { label: 'Fix plan', stages: [4] },
]
const DOCS: {
  key: string
  label: string
  icon: ReactNode
  tone: string
  from: [string, string, string]
}[] = [
  {
    key: 'aadhaar',
    label: 'Aadhaar',
    icon: <IdIcon />,
    tone: 'bg-emerald-600',
    from: ['-130%', '-50%', '-14deg'],
  },
  {
    key: 'pan',
    label: 'PAN',
    icon: <CardIcon />,
    tone: 'bg-blue-700',
    from: ['130%', '-50%', '12deg'],
  },
  {
    key: 'bank',
    label: 'Bank',
    icon: <BankIcon />,
    tone: 'bg-teal-600',
    from: ['-130%', '60%', '10deg'],
  },
  {
    key: 'uan',
    label: 'EPFO (UAN)',
    icon: <UserIcon />,
    tone: 'bg-[#e8811a]',
    from: ['130%', '60%', '-12deg'],
  },
]
const css = (v: Record<string, string>) => v as CSSProperties

function useVisible<T extends Element>() {
  const ref = useRef<T>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return setVisible(true)
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), {
      threshold: 0.2,
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return [ref, visible] as const
}

export function HeroFlow() {
  const [reduced] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [ref, visible] = useVisible<HTMLDivElement>()
  const [stage, setStage] = useState(reduced ? 4 : 0)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (reduced || !visible) return
    const t = setTimeout(() => setStage((s) => (s + 1) % DUR.length), DUR[stage])
    return () => clearTimeout(t)
  }, [stage, tick, visible, reduced])

  const jump = (s: number) => {
    setStage(s)
    setTick((t) => t + 1)
  }

  return (
    <div ref={ref} className={cx('hf relative mx-auto w-full min-w-0 max-w-[540px] lg:mr-0', !visible && 'hf-paused', reduced && 'hf-static')}>
      <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[48px] bg-gradient-to-br from-amber-200/60 via-white/0 to-emerald-200/60 blur-2xl" />
      <div className="overflow-hidden rounded-2xl bg-white shadow-[0_40px_80px_-30px_rgba(24,24,27,.45)] ring-1 ring-zinc-200">
        <div className="flex items-center gap-2 border-b border-zinc-100 bg-zinc-50/90 px-3 py-2">
          <span className="flex shrink-0 gap-1">
            {['bg-[#ff9933]', 'bg-zinc-300', 'bg-[#138808]'].map((c) => (
              <span key={c} className={cx('size-2.5 rounded-full', c)} />
            ))}
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-1 truncate rounded-md bg-white px-2 py-0.5 text-[11px] text-zinc-500 ring-1 ring-zinc-200">
            <span className="size-3 shrink-0 text-emerald-600">
              <LockIcon />
            </span>
            pf-ready.web.app
          </span>
          <span
            className={cx(
              'inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold ring-1 transition-colors',
              stage === 1 || stage === 2 ? 'hf-pulse bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-white text-zinc-500 ring-zinc-200',
            )}
          >
            <span className="font-mono">0</span> bytes uploaded
          </span>
        </div>
        <div className="relative h-[364px] sm:h-[372px]">
          <div key={`${stage}-${tick}`} className="hf-stage absolute inset-0 p-4 sm:p-5">
            {stage === 0 && <AddPhotos />}
            {stage === 1 && <Reading />}
            {stage === 2 && <Fields />}
            {stage === 3 && <CrossCheck />}
            {stage === 4 && <FixPlan />}
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-1.5" role="group" aria-label="How PF Ready works">
        {PILLS.map((p, i) => {
          const on = p.stages.includes(stage)
          const total = p.stages.reduce((a, s) => a + DUR[s], 0)
          const before = p.stages.filter((s) => s < stage).reduce((a, s) => a + DUR[s], 0)
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => jump(p.stages[0])}
              aria-pressed={on}
              className={cx(
                'relative min-w-0 overflow-hidden rounded-lg px-2 py-2 text-left ring-1 transition',
                on ? 'bg-[#0b2a6f] text-white shadow-lg ring-zinc-900' : 'bg-white/85 text-zinc-600 ring-zinc-200 hover:text-zinc-900 hover:ring-zinc-300',
              )}
            >
              <span className={cx('block text-[10px] font-bold', on ? 'text-[#ffb366]' : 'text-zinc-400')}>{i + 1}</span>
              <span className="block text-[11px] font-semibold leading-tight sm:text-[12px]">{p.label}</span>
              {on && !reduced && (
                <span
                  key={`${stage}-${tick}`}
                  className="hf-progress absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-[#ff9933] via-white to-[#138808]"
                  style={css({
                    '--from': String(before / total),
                    '--to': String((before + DUR[stage]) / total),
                    animationDuration: `${DUR[stage]}ms`,
                  })}
                />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Caption({ n, title, sub }: { n: number; title: string; sub: string }) {
  return (
    <div className="hf-rise flex items-start gap-2.5">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#0b2a6f] text-[12px] font-bold text-white">{n}</span>
      <div className="min-w-0">
        <div className="display text-[15px] leading-tight text-zinc-900 sm:text-base">{title}</div>
        <div className="text-[11px] leading-snug text-zinc-500 sm:text-xs">{sub}</div>
      </div>
    </div>
  )
}

function DocTag({ d }: { d: (typeof DOCS)[number] }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-zinc-800 shadow-sm ring-1 ring-zinc-200">
      <span className={cx('flex size-4 items-center justify-center rounded p-[2px] text-white', d.tone)}>{d.icon}</span>
      {d.label}
    </span>
  )
}

function AddPhotos() {
  return (
    <div className="flex h-full flex-col">
      <Caption n={1} title="Add four photos" sub="Aadhaar, PAN, bank passbook and your UAN profile" />
      <div className="mt-3 grid min-h-0 flex-1 grid-cols-2 gap-2.5">
        {DOCS.map((d, i) => (
          <div
            key={d.key}
            className="hf-fly relative min-w-0 overflow-hidden rounded-xl bg-zinc-100 shadow-sm ring-1 ring-zinc-200"
            style={css({
              '--fx': d.from[0],
              '--fy': d.from[1],
              '--fr': d.from[2],
              animationDelay: `${120 + i * 220}ms`,
            })}
          >
            <img src={img(`/specimens/B-${d.key}.jpg`)} alt="" className="size-full object-cover object-top" />
            <span className="absolute left-1.5 top-1.5">
              <DocTag d={d} />
            </span>
            <span
              className="hf-pop absolute bottom-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-emerald-600 p-1 text-white shadow"
              style={{ animationDelay: `${700 + i * 220}ms` }}
            >
              <CheckIcon />
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function IdPhoto({ scanning, children }: { scanning?: boolean; children?: ReactNode }) {
  return (
    <div className="relative min-h-0 min-w-0 overflow-hidden rounded-xl bg-zinc-100 ring-1 ring-zinc-200">
      <img src={img('/specimens/B-aadhaar.jpg')} alt="Specimen ID card of Arun, a fictional worker" className="size-full object-cover object-top" />
      {scanning && (
        <>
          <div className="pointer-events-none absolute inset-0 bg-emerald-900/10" />
          <div className="hf-scan pointer-events-none absolute inset-x-0 h-12 bg-gradient-to-b from-transparent to-emerald-400/45">
            <div className="absolute inset-x-0 bottom-0 h-0.5 bg-emerald-400 shadow-[0_0_12px_2px_rgba(52,211,153,.8)]" />
          </div>
          {['left-2 top-2 border-l-2 border-t-2', 'right-2 top-2 border-r-2 border-t-2', 'bottom-2 left-2 border-b-2 border-l-2', 'bottom-2 right-2 border-b-2 border-r-2'].map((c) => (
            <span key={c} className={cx('absolute size-5 rounded-[3px] border-emerald-400', c)} />
          ))}
        </>
      )}
      {children}
    </div>
  )
}

function Reading() {
  return (
    <div className="flex h-full flex-col">
      <Caption n={2} title="Read on this device" sub="Gemini Nano reads each photo. Nothing is uploaded." />
      <div className="mt-3 grid min-h-0 flex-1 grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-3">
        <IdPhoto scanning />
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="hf-pop inline-flex items-center gap-1.5 self-start rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white shadow-sm">
            <span className="size-3">
              <SparkIcon />
            </span>
            Gemini Nano · on this device
          </span>
          {DOCS.map((d, i) => (
            <div key={d.key} className="hf-slide flex items-center gap-2 rounded-lg bg-white px-2 py-1.5 ring-1 ring-zinc-200" style={{ animationDelay: `${150 + i * 120}ms` }}>
              <span className={cx('flex size-5 shrink-0 items-center justify-center rounded p-[3px] text-white', d.tone)}>{d.icon}</span>
              <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-zinc-700">{d.label}</span>
              <span className="relative size-4 shrink-0">
                <span className="hf-spin absolute inset-0 rounded-full border-2 border-emerald-200 border-t-emerald-600" />
                <span className="hf-pop absolute inset-0 flex items-center justify-center rounded-full bg-emerald-600 p-[3px] text-white" style={{ animationDelay: `${650 + i * 450}ms` }}>
                  <CheckIcon />
                </span>
              </span>
            </div>
          ))}
          <div className="mt-auto flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
            <span className="size-3">
              <LockIcon />
            </span>
            Photos stay on this device
          </div>
        </div>
      </div>
    </div>
  )
}

const FIELDS: { label: string; value: string; ok: boolean; icon: ReactNode }[] = [
  { label: 'Name', value: 'ARUN PRAKASH', ok: true, icon: <UserIcon /> },
  {
    label: 'Date of birth',
    value: '12-03-1990',
    ok: false,
    icon: <CalendarIcon />,
  },
  { label: 'Aadhaar', value: '•••• 5040', ok: true, icon: <IdIcon /> },
]

function Fields() {
  return (
    <div className="flex h-full flex-col">
      <Caption n={2} title="Fields come out as text" sub="Read in about 2 s. You can correct anything." />
      <div className="mt-3 grid min-h-0 flex-1 grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-3">
        <IdPhoto>
          <span className="absolute bottom-2 left-2">
            <DocTag d={DOCS[0]} />
          </span>
        </IdPhoto>
        <div className="flex min-w-0 flex-col justify-center gap-2">
          {FIELDS.map((f, i) => (
            <div key={f.label} className="hf-slide rounded-lg bg-white px-2.5 py-1.5 shadow-sm ring-1 ring-zinc-200" style={{ animationDelay: `${200 + i * 550}ms` }}>
              <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-zinc-400">
                <span className="size-3 text-emerald-600">{f.icon}</span>
                {f.label}
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-1">
                <span
                  className="hf-type font-mono text-[12px] font-semibold text-zinc-900 sm:text-[13px]"
                  style={css({
                    '--n': String(f.value.length),
                    animationDelay: `${350 + i * 550}ms`,
                  })}
                >
                  {f.value}
                </span>
                {f.ok && (
                  <span className="hf-pop flex size-4 shrink-0 items-center justify-center rounded-full bg-emerald-600 p-[3px] text-white" style={{ animationDelay: `${900 + i * 550}ms` }}>
                    <CheckIcon />
                  </span>
                )}
              </div>
            </div>
          ))}
          <span
            className="hf-rise inline-flex items-center gap-1 self-start rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200"
            style={{ animationDelay: '1900ms' }}
          >
            <span className="size-3">
              <LockIcon />
            </span>
            On this device · 2.1 s
          </span>
        </div>
      </div>
    </div>
  )
}

type Cell = { v: string; s: 'ok' | 'bad' | 'none' }
const GRID: { icon: ReactNode; label: string; cells: Cell[] }[] = [
  {
    icon: <UserIcon />,
    label: 'Name',
    cells: [
      { v: 'ARUN P.', s: 'ok' },
      { v: 'ARUN P.', s: 'ok' },
      { v: 'ARUN P.', s: 'ok' },
      { v: 'ARUN P.', s: 'ok' },
    ],
  },
  {
    icon: <CalendarIcon />,
    label: 'Date of birth',
    cells: [
      { v: '12-03-1990', s: 'ok' },
      { v: '12-03-1990', s: 'ok' },
      { v: '—', s: 'none' },
      { v: '03-12-1990', s: 'bad' },
    ],
  },
  {
    icon: <IdIcon />,
    label: 'Aadhaar number',
    cells: [
      { v: '••5040', s: 'ok' },
      { v: '—', s: 'none' },
      { v: '—', s: 'none' },
      { v: '••5040', s: 'ok' },
    ],
  },
  {
    icon: <BankIcon />,
    label: 'Bank',
    cells: [
      { v: '—', s: 'none' },
      { v: '—', s: 'none' },
      { v: '••6610', s: 'ok' },
      { v: '••6610', s: 'ok' },
    ],
  },
]

function CrossCheck() {
  return (
    <div className="flex h-full flex-col">
      <Caption n={3} title="Cross-check in code" sub="Fixed rules compare all four records. No AI decides." />
      <div className="mt-3 flex min-h-0 flex-1 flex-col justify-between gap-2.5">
        <div className="shrink-0 overflow-hidden rounded-xl ring-1 ring-zinc-200">
          <div className="grid grid-cols-[20px_repeat(4,minmax(0,1fr))] gap-1.5 bg-zinc-50 px-2 py-1.5">
            <span />
            {DOCS.map((d) => (
              <span key={d.key} className="flex min-w-0 items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-zinc-500">
                <span className={cx('flex size-3.5 shrink-0 items-center justify-center rounded-[3px] p-[1.5px] text-white', d.tone)}>{d.icon}</span>
                <span className="truncate">{d.key === 'uan' ? 'EPFO' : d.label}</span>
              </span>
            ))}
          </div>
          {GRID.map((row, r) => (
            <div key={row.label} className="relative grid grid-cols-[20px_repeat(4,minmax(0,1fr))] items-center gap-1.5 border-t border-zinc-100 px-2 pb-1.5 pt-2.5">
              <span
                className={cx(
                  'hf-draw absolute left-8 right-3 top-1/2 h-0.5 -translate-y-1/2 rounded-full',
                  r === 1 ? 'bg-gradient-to-r from-emerald-300 via-emerald-300 to-rose-400' : 'bg-emerald-200',
                )}
                style={{ animationDelay: `${250 + r * 300}ms` }}
              />
              <span className="relative size-4 text-zinc-400" title={row.label}>
                {row.icon}
              </span>
              {row.cells.map((c, j) => (
                <span
                  key={j}
                  className={cx(
                    'relative flex min-w-0 items-center rounded-md px-1 py-1 font-mono text-[9px] sm:px-1.5 sm:text-[10px]',
                    c.s === 'bad' ? 'hf-flash bg-rose-50 text-rose-800 ring-1 ring-rose-300' : c.s === 'ok' ? 'hf-pop bg-emerald-50 text-zinc-800 ring-1 ring-emerald-200' : 'hf-pop text-zinc-300',
                  )}
                  style={{
                    animationDelay: c.s === 'bad' ? `${400 + r * 300 + j * 90}ms, ${900 + r * 300 + j * 90}ms` : `${400 + r * 300 + j * 90}ms`,
                  }}
                >
                  <span className="truncate">{c.v}</span>
                  {c.s !== 'none' && (
                    <span
                      className={cx(
                        'absolute -right-1 -top-1.5 flex size-3.5 items-center justify-center rounded-full p-[2px] text-white ring-2 ring-white',
                        c.s === 'ok' ? 'bg-emerald-600' : 'bg-rose-600',
                      )}
                    >
                      {c.s === 'ok' ? <CheckIcon /> : <CrossIcon />}
                    </span>
                  )}
                </span>
              ))}
            </div>
          ))}
        </div>
        <div className="hf-rise flex items-start gap-2.5 rounded-xl bg-rose-50 p-2.5 ring-1 ring-rose-200" style={{ animationDelay: '1700ms' }}>
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-rose-500 p-1.5 text-white">
            <CrossIcon />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[13px] font-bold text-zinc-900">Day and month swapped</span>
              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-rose-700">Blocks claim</span>
            </div>
            <div className="font-mono text-[10px] text-zinc-600">Aadhaar 12-03 · EPFO 03-12</div>
          </div>
        </div>
        <div className="hf-rise flex items-center gap-1.5 text-[10px] font-semibold text-zinc-500" style={{ animationDelay: '1900ms' }}>
          <span className="size-3.5 text-zinc-700">
            <GearIcon />
          </span>
          Same rules, same answer, every time. Works offline.
        </div>
      </div>
    </div>
  )
}

function Ring({ score }: { score: number }) {
  const r = 30
  const c = 2 * Math.PI * r
  return (
    <div className="relative size-[76px] shrink-0">
      <svg viewBox="0 0 76 76" className="size-full -rotate-90">
        <circle cx="38" cy="38" r={r} fill="none" stroke="#f1f1f4" strokeWidth="8" />
        <circle
          className="hf-ring"
          cx="38"
          cy="38"
          r={r}
          fill="none"
          stroke="#e11d48"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          style={css({ '--c': `${c}px` })}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="display text-xl leading-none text-zinc-900">{score}</span>
        <span className="text-[7px] font-bold uppercase tracking-wider text-rose-600">not ready</span>
      </div>
    </div>
  )
}

function FixPlan() {
  return (
    <div className="flex h-full flex-col">
      <Caption n={4} title="Your fix plan" sub="What to fix first. Then the cloud writes it in your language." />
      <div className="mt-3 flex min-h-0 flex-1 flex-col justify-between gap-3">
        <div className="flex items-center gap-3">
          <Ring score={75} />
          <div className="hf-rise min-w-0 flex-1 rounded-xl bg-zinc-50 p-3 ring-1 ring-zinc-200" style={{ animationDelay: '500ms' }}>
            <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-rose-700">1 · Blocks claim</span>
            <div className="mt-1 text-[13px] font-bold leading-snug text-zinc-900">Correct your date of birth in EPFO</div>
            <div className="text-[10px] leading-snug text-zinc-500">EPFO portal → Manage → Modify Basic Details</div>
          </div>
        </div>
        <div className="relative rounded-xl bg-gradient-to-r from-emerald-50 via-white to-blue-50 px-3 pb-3 pt-5 ring-1 ring-zinc-200">
          <div className="absolute inset-y-2 left-1/2 border-l-2 border-dashed border-rose-300" />
          <span className="absolute left-1/2 top-1.5 -translate-x-1/2 rounded bg-white px-1.5 text-[8px] font-bold uppercase tracking-wider text-rose-600 ring-1 ring-rose-200">Privacy line</span>
          <div className="relative mt-2 h-6 overflow-hidden">
            <code
              className="hf-packet absolute top-0 whitespace-nowrap rounded-md bg-[#0b2a6f] px-2 py-1 font-mono text-[9px] text-emerald-300 shadow-lg sm:text-[10px]"
              style={{ animationDelay: '1100ms' }}
            >
              {'{"issues":["DOB_DAY_MONTH_SWAP"]}'}
            </code>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="inline-flex min-w-0 items-center gap-1 rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <span className="size-3 shrink-0">
                <LockIcon />
              </span>
              <span className="truncate">
                <span className="sm:hidden">Values stay</span>
                <span className="hidden sm:inline">Your values stay here</span>
              </span>
            </span>
            <span className="hf-pop inline-flex min-w-0 items-center gap-1 rounded-md bg-blue-700 px-2 py-1 text-[10px] font-semibold text-white shadow" style={{ animationDelay: '2600ms' }}>
              <span className="size-3 shrink-0">
                <CloudIcon />
              </span>
              <span className="truncate">
                <span className="hidden sm:inline">Fix plan in </span>
                <span className="lang-ta">தமிழ்</span>
                <span className="sm:hidden"> plan</span> + <span className="hidden sm:inline">request </span>letter
              </span>
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {LANGS.map(([l, cls], i) => (
            <span
              key={l}
              className={cx('hf-pop rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1', cls, i === 1 ? 'bg-emerald-600 text-white ring-emerald-600' : 'bg-white text-zinc-700 ring-zinc-200')}
              style={{ animationDelay: `${2900 + i * 90}ms` }}
            >
              {l}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

const LANGS: [string, string][] = [
  ['English', ''],
  ['தமிழ்', 'lang-ta'],
  ['हिन्दी', 'lang-hi'],
  ['తెలుగు', 'lang-te'],
  ['ಕನ್ನಡ', 'lang-kn'],
  ['+3', ''],
]
