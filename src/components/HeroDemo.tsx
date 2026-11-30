import { useEffect, useRef, useState, type ReactNode } from 'react'
import { img as imgUrl, personUrl } from '../lib/samples'
const img = imgUrl
import { CheckIcon, CloudIcon, CrossIcon, GearIcon, LangIcon, LockIcon, SparkIcon, WifiOffIcon, cx } from './ui'

/**
 * Auto-playing product story for the hero: five short scenes built from the
 * app's own look (no video file). Loops, can be paused, and each scene can be
 * opened from the progress bar. Uses the fictional SPECIMEN worker "Arun".
 */

const SCENES = [
  { ms: 6400, step: 'Read', caption: 'Gemini Nano reads the photo on your laptop', tone: 'text-emerald-700', icon: <SparkIcon /> },
  { ms: 4200, step: 'All four', caption: 'All four documents. No upload, even offline', tone: 'text-emerald-700', icon: <WifiOffIcon /> },
  { ms: 5200, step: 'Compare', caption: 'Plain code finds the mismatch, not the AI', tone: 'text-zinc-800', icon: <GearIcon /> },
  { ms: 4600, step: 'Fix plan', caption: 'Fix plan in Tamil, Hindi and 5 more Indian languages', tone: 'text-blue-700', icon: <LangIcon /> },
  { ms: 5200, step: 'Proof', caption: 'Proof: the cloud saw only an issue code', tone: 'text-emerald-700', icon: <LockIcon /> },
] as const
const TICK = 50

export function HeroDemo({ framed = true }: { framed?: boolean }) {
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const [{ scene, local }, setPos] = useState({ scene: reduced ? 2 : 0, local: reduced ? 99999 : 0 })
  const [playing, setPlaying] = useState(!reduced)
  const [visible, setVisible] = useState(true)
  const box = useRef<HTMLDivElement>(null)

  // Pause while scrolled out of view or the tab is hidden.
  useEffect(() => {
    const el = box.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!playing || !visible) return
    const id = setInterval(() => {
      if (document.hidden) return
      // Pure updater: safe if React calls it twice.
      setPos((p) => {
        const next = p.local + TICK
        return next >= SCENES[p.scene].ms ? { scene: (p.scene + 1) % SCENES.length, local: 0 } : { scene: p.scene, local: next }
      })
    }, TICK)
    return () => clearInterval(id)
  }, [playing, visible])

  const go = (i: number) => setPos({ scene: i, local: 0 })
  const s = SCENES[scene]

  return (
    <div ref={box} className={cx('relative w-full min-w-0', framed && 'rise-2 mx-auto max-w-[580px] lg:mx-0')}>
      {framed && <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[40px] bg-gradient-to-br from-emerald-100 via-teal-50 to-blue-100 opacity-80 blur-2xl" />}
      <div className="shot-frame overflow-hidden rounded-2xl bg-white ring-1 ring-zinc-900/10">
        {/* window bar */}
        <div className="flex items-center gap-1.5 border-b border-zinc-100 bg-zinc-50 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-rose-300" />
          <span className="size-2.5 rounded-full bg-amber-300" />
          <span className="size-2.5 rounded-full bg-emerald-300" />
          <span className="ml-3 truncate rounded-md bg-white px-2 py-0.5 text-[11px] text-zinc-400 ring-1 ring-zinc-200">pf-ready.web.app</span>
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
            <span className="size-2.5">
              <LockIcon />
            </span>
            Sent to cloud: <b className="font-mono">0</b>
          </span>
        </div>

        {/* stage */}
        <div className="relative h-[340px] overflow-hidden bg-white sm:h-[360px]">
          <div key={scene} className="scene-in absolute inset-0 p-4 sm:p-5">
            {scene === 0 && <SceneRead t={local} />}
            {scene === 1 && <SceneFour t={local} />}
            {scene === 2 && <SceneCompare t={local} />}
            {scene === 3 && <ScenePlan t={local} />}
            {scene === 4 && <SceneProof t={local} />}
          </div>
        </div>

        {/* caption + controls */}
        <div className="border-t border-zinc-100 bg-zinc-50/70 px-4 pb-3 pt-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
              {scene + 1}/{SCENES.length}
            </span>
            <span className={cx('size-4 shrink-0', s.tone)}>{s.icon}</span>
            <span key={scene} className="rise min-w-0 flex-1 text-[13px] font-semibold leading-snug text-zinc-800 sm:truncate sm:text-sm">
              {s.caption}
            </span>
            <button
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause demo' : 'Play demo'}
              className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-100"
            >
              {playing ? (
                <svg viewBox="0 0 24 24" className="size-3 fill-current">
                  <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="ml-0.5 size-3 fill-current">
                  <path d="M7 4v16l13-8z" />
                </svg>
              )}
            </button>
          </div>
          <div className="mt-2.5 grid grid-cols-5 gap-1.5">
            {SCENES.map((x, i) => (
              <button key={x.step} onClick={() => go(i)} className="group text-left" aria-label={`Show step ${i + 1}: ${x.step}`}>
                <span className="block h-1 overflow-hidden rounded-full bg-zinc-200">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-emerald-500 to-blue-500"
                    style={{ width: i < scene ? '100%' : i === scene ? `${Math.min(100, (local / x.ms) * 100)}%` : '0%' }}
                  />
                </span>
                <span className={cx('mt-1 block truncate text-[10px] font-semibold', i === scene ? 'text-zinc-800' : 'text-zinc-400 group-hover:text-zinc-600')}>{x.step}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ helpers

const at = (t: number, ms: number) => t >= ms
const typed = (text: string, t: number, start: number, cps = 28) => text.slice(0, Math.max(0, Math.floor(((t - start) / 1000) * cps)))

function Badge({ show, children, tone = 'emerald' }: { show: boolean; children: ReactNode; tone?: 'emerald' | 'blue' | 'zinc' }) {
  const cls = {
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    blue: 'bg-blue-50 text-blue-700 ring-blue-200',
    zinc: 'bg-zinc-100 text-zinc-700 ring-zinc-200',
  }[tone]
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset transition-all duration-300',
        cls,
        show ? 'scale-100 opacity-100' : 'scale-90 opacity-0',
      )}
    >
      {children}
    </span>
  )
}

function Field({ label, value, t, start }: { label: string; value: string; t: number; start: number }) {
  const v = typed(value, t, start)
  const active = t >= start && v.length < value.length
  return (
    <div className="min-w-0">
      <div className="text-[9px] font-semibold uppercase tracking-wider text-zinc-400">{label}</div>
      <div className={cx('mt-0.5 flex h-8 items-center rounded-md border px-2 font-mono text-[12px] text-zinc-900 transition-colors', active ? 'border-emerald-400 ring-2 ring-emerald-100' : 'border-zinc-200')}>
        <span className="truncate">{v}</span>
        {active && <span className="pulse-dot ml-px inline-block h-3.5 w-px bg-emerald-600" />}
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ scenes

function SceneRead({ t }: { t: number }) {
  const dropped = t >= 1100
  const reading = dropped && t < 3000
  const read = t >= 3000
  // Cursor drags a photo file from the corner into the drop zone.
  const drag = Math.min(1, t / 1000)
  const ease = 1 - Math.pow(1 - drag, 3)
  return (
    <div className="relative flex h-full flex-col">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src={personUrl('B')} alt="" className="size-7 rounded-full object-cover ring-2 ring-white shadow" />
          <span className="display text-[15px] text-zinc-900">Arun · Aadhaar</span>
        </div>
        <Badge show={read}>
          <span className="size-3">
            <LockIcon />
          </span>
          On this device · 2.1 s
        </Badge>
      </div>
      <div
        className={cx(
          'relative mt-3 flex h-[132px] items-center justify-center overflow-hidden rounded-lg border-2 border-dashed transition-colors duration-300',
          dropped ? 'border-zinc-200 bg-zinc-50' : 'border-emerald-300 bg-emerald-50/60',
          reading && 'scan-sweep',
        )}
      >
        {dropped ? (
          <img src={img("/specimens/B-aadhaar.jpg")} alt="Specimen ID card" className={cx('pop h-full object-contain transition-opacity', reading ? 'opacity-75' : 'opacity-100')} />
        ) : (
          <span className="text-[12px] font-semibold text-emerald-700">Drop a photo · read on this device</span>
        )}
        {reading && <span className="absolute bottom-2 left-2 rounded-full bg-emerald-700/90 px-2 py-0.5 text-[10px] font-semibold text-white">Reading on this device…</span>}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="col-span-2">
          <Field label="Name" value="Arun Prakash" t={t} start={3100} />
        </div>
        <Field label="Date of birth" value="12-03-1990" t={t} start={3650} />
        <Field label="Aadhaar number" value="4918 3726 5040" t={t} start={4150} />
      </div>
      {!dropped && (
        <div
          className="pointer-events-none absolute z-10"
          style={{ left: `${88 - ease * 46}%`, top: `${92 - ease * 62}%`, transform: `rotate(${-8 + ease * 8}deg)` }}
        >
          <img src={img("/specimens/B-aadhaar.jpg")} alt="" className="w-24 rounded-md shadow-xl ring-1 ring-zinc-900/10" />
          <svg viewBox="0 0 24 24" className="absolute -bottom-3 -right-2 size-6 drop-shadow">
            <path d="M5 3l14 7-6 2-2 6z" fill="#18181b" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        </div>
      )}
    </div>
  )
}

function SceneFour({ t }: { t: number }) {
  const docs = [
    ['B-aadhaar', 'Aadhaar', '2.1 s'],
    ['B-pan', 'PAN', '2.0 s'],
    ['B-bank', 'Bank', '1.7 s'],
    ['B-uan', 'UAN profile', '2.3 s'],
  ]
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <span className="display text-[15px] text-zinc-900">4 documents</span>
        <Badge show={at(t, 2600)} tone="zinc">
          <span className="size-3">
            <WifiOffIcon />
          </span>
          Wi-Fi off · still works
        </Badge>
      </div>
      <div className="mt-3 grid flex-1 grid-cols-2 gap-2.5">
        {docs.map(([img, label, ms], i) => {
          const done = at(t, 450 + i * 550)
          return (
            <div key={img} className={cx('relative overflow-hidden rounded-lg border bg-zinc-50 transition-colors duration-300', done ? 'border-emerald-300' : 'border-zinc-200')}>
              <img src={imgUrl(`/specimens/${img}.jpg`)} alt="" className={cx('h-full w-full object-cover object-top transition-opacity', done ? 'opacity-100' : 'opacity-50')} />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-white via-white/95 to-white/0 px-2 pb-1.5 pt-4">
                <span className="text-[11px] font-bold text-zinc-800">{label}</span>
                <Badge show={done}>
                  <span className="size-2.5">
                    <CheckIcon />
                  </span>
                  {ms}
                </Badge>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Cell({ s, show }: { s: 'ok' | 'block' | 'na'; show: boolean }) {
  if (s === 'na') return <span className={cx('text-zinc-300 transition-opacity', show ? 'opacity-100' : 'opacity-0')}>—</span>
  return (
    <span
      className={cx(
        'inline-flex size-[18px] items-center justify-center rounded-full p-[3.5px] text-white transition-all duration-300',
        s === 'ok' ? 'bg-emerald-500' : 'bg-rose-500',
        show ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
      )}
    >
      {s === 'ok' ? <CheckIcon /> : <CrossIcon />}
    </span>
  )
}

function SceneCompare({ t }: { t: number }) {
  const rows: [string, ('ok' | 'block' | 'na')[]][] = [
    ['Name', ['ok', 'ok', 'ok', 'ok']],
    ['Date of birth', ['ok', 'ok', 'na', 'block']],
    ['Aadhaar', ['ok', 'na', 'na', 'ok']],
    ['Bank account', ['na', 'na', 'ok', 'ok']],
  ]
  const flagged = at(t, 2300)
  const score = flagged ? 75 : 100
  const r = 17
  const c = 2 * Math.PI * r
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3">
        <div className="relative size-12 shrink-0">
          <svg viewBox="0 0 44 44" className="size-full -rotate-90">
            <circle cx="22" cy="22" r={r} fill="none" stroke="#f1f1f4" strokeWidth="5" />
            <circle
              cx="22"
              cy="22"
              r={r}
              fill="none"
              stroke={flagged ? '#e11d48' : '#138808'}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c * (1 - score / 100)}
              style={{ transition: 'stroke-dashoffset .8s ease, stroke .4s' }}
            />
          </svg>
          <span className="display absolute inset-0 flex items-center justify-center text-[13px] text-zinc-900">{score}</span>
        </div>
        <div className="min-w-0">
          <Badge show tone={flagged ? 'zinc' : 'emerald'}>
            <span className="size-3">
              <GearIcon />
            </span>
            Checked in code
          </Badge>
          <div className="display mt-1 truncate text-[15px] text-zinc-900">{flagged ? '1 issue would get it returned' : 'Comparing 4 records…'}</div>
        </div>
      </div>
      <table className="mt-3 w-full text-[11px]">
        <thead>
          <tr className="text-left text-[9px] font-semibold uppercase tracking-wider text-zinc-400">
            <th className="py-1.5 font-semibold">Field</th>
            <th className="font-semibold">Aadhaar</th>
            <th className="font-semibold">PAN</th>
            <th className="font-semibold">Bank</th>
            <th className="font-semibold text-emerald-700">EPFO</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, cells], ri) => {
            const bad = cells.includes('block') && flagged
            return (
              <tr key={label} className={cx('border-t border-zinc-100 transition-colors duration-500', bad && 'bg-rose-50')}>
                <td className="py-[7px] font-semibold text-zinc-700">{label}</td>
                {cells.map((x, ci) => (
                  <td key={ci}>
                    <Cell s={x === 'block' && !flagged ? 'na' : x} show={at(t, 250 + ri * 380 + ci * 70) && (x !== 'block' || flagged)} />
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className={cx('mt-auto rounded-lg bg-rose-50 p-2.5 ring-1 ring-rose-100 transition-all duration-500', flagged ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0')}>
        <div className="text-[12px] font-bold text-rose-800">Day and month are swapped</div>
        <div className="mt-0.5 font-mono text-[11px] text-rose-700">Aadhaar 12-03-1990 · EPFO 03-12-1990</div>
      </div>
    </div>
  )
}

function ScenePlan({ t }: { t: number }) {
  const ta = at(t, 1700)
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2">
        <span className="display text-[15px] text-zinc-900">Your fix plan</span>
        <div className="grid grid-cols-3 rounded-lg bg-zinc-100 p-0.5 text-[11px] font-semibold">
          <span className={cx('rounded-md px-2 py-1 text-center transition', !ta ? 'bg-white text-emerald-700 shadow-sm' : 'text-zinc-500')}>English</span>
          <span className={cx('lang-ta rounded-md px-2 py-1 text-center leading-none transition', ta ? 'bg-white text-emerald-700 shadow-sm' : 'text-zinc-500')}>தமிழ்</span>
          <span className="lang-hi rounded-md px-2 py-1 text-center leading-none text-zinc-500">हिन्दी</span>
        </div>
      </div>
      <div className="mt-3 rounded-xl p-3.5 ring-1 ring-zinc-200">
        <div className="flex gap-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-rose-600 text-[13px] font-bold text-white">1</span>
          <div className="min-w-0">
            <div key={String(ta)} className={cx('rise text-[14px] font-bold leading-snug text-zinc-900', ta && 'lang-ta')}>
              {ta ? 'பிறந்த தேதியில் மாறியுள்ள நாள், மாதத்தை சரிசெய்யுங்கள்' : 'Fix the swapped day and month in your date of birth'}
            </div>
            <div key={`b${ta}`} className={cx('rise mt-1 text-[12px] leading-relaxed text-zinc-600', ta && 'lang-ta')}>
              {ta ? 'EPFO-வில் Modify Basic Details மூலம் திருத்தவும்; முதலாளி ஒப்புதல் தேவை.' : 'Correct it in EPFO with Modify Basic Details; your employer approves.'}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
              <span className="rounded bg-zinc-50 px-1.5 py-0.5 text-zinc-600 ring-1 ring-zinc-200">
                <b className="text-zinc-800">Who:</b> You + employer
              </span>
              <span className="rounded bg-rose-50 px-1.5 py-0.5 font-bold uppercase text-rose-700">Blocks claim</span>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-auto space-y-2">
        <div className={cx('flex items-center gap-2 transition-all duration-500', ta ? 'opacity-100' : 'opacity-0')}>
          <Badge show={ta} tone="blue">
            <span className="size-3">
              <CloudIcon />
            </span>
            Gemini in the cloud · 2.4 s
          </Badge>
        </div>
        <div className={cx('rounded-lg bg-zinc-900 px-3 py-2 font-mono text-[11px] text-emerald-300 transition-all duration-500', at(t, 600) ? 'opacity-100' : 'opacity-0')}>
          <span className="text-zinc-500">sent → </span>
          {typed('{ "issues": ["DOB_DAY_MONTH_SWAP"] }', t, 700, 40)}
        </div>
      </div>
    </div>
  )
}

function SceneProof({ t }: { t: number }) {
  const n = (to: number, start: number) => (at(t, start) ? to : 0)
  const stats: [string, number, string][] = [
    ['On this device', n(5, 300), 'text-emerald-700'],
    ['Cloud calls', n(1, 600), 'text-blue-700'],
    ['Personal fields sent', 0, 'text-emerald-700'],
  ]
  const checks = ['Your name', 'Aadhaar number', 'PAN', 'Date of birth', 'Bank account']
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <span className="display text-[15px] text-zinc-900">Privacy receipt</span>
        <Badge show={at(t, 2900)}>
          <span className="size-3">
            <LockIcon />
          </span>
          Verified on this device
        </Badge>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {stats.map(([label, v, tone]) => (
          <div key={label} className="rounded-lg bg-zinc-50 p-2 text-center">
            <div className={cx('display text-2xl', tone)}>{v}</div>
            <div className="text-[9px] font-semibold uppercase leading-tight tracking-wide text-zinc-400">{label}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400">Every request leaving this page, searched for:</div>
      <ul className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1">
        {checks.map((c, i) => (
          <li key={c} className={cx('flex items-center gap-1.5 text-[12px] transition-opacity duration-300', at(t, 900 + i * 330) ? 'opacity-100' : 'opacity-0')}>
            <span className="size-3.5 text-emerald-600">
              <CheckIcon />
            </span>
            <span className="text-zinc-700">{c}</span>
            <span className="ml-auto font-mono text-[11px] font-semibold text-emerald-700">0</span>
          </li>
        ))}
      </ul>
      <div className={cx('mt-4 rounded-lg bg-emerald-50 px-3 py-3 text-center ring-1 ring-emerald-200 transition-all duration-500', at(t, 2900) ? 'opacity-100' : 'translate-y-2 opacity-0')}>
        <span className="display text-[15px] text-emerald-800">0 bytes of your documents left this device</span>
      </div>
    </div>
  )
}
