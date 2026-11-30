import type { ReactNode } from 'react'
import { PERSONAS, type Persona } from '../lib/samples'
import {
  ArrowRight,
  BankIcon,
  Button,
  CardIcon,
  CheckIcon,
  CloudIcon,
  CrossIcon,
  GearIcon,
  IdIcon,
  LangIcon,
  LaptopIcon,
  LockIcon,
  PhoneIcon,
  SourceBadge,
  SparkIcon,
  UserIcon,
  WifiOffIcon,
  cx,
} from './ui'

const REPO = 'https://github.com/sivat241meta/pf-ready'

export function Landing({ onBegin, onPersona }: { onBegin: () => void; onPersona: (p: Persona) => void }) {
  return (
    <>
      <Hero onBegin={onBegin} onSample={() => onPersona(PERSONAS[1])} />
      <StatStrip />
      <HowItWorks />
      <WhereItRuns />
      <Samples onPersona={onPersona} />
      <Devices />
      <FinalCta onBegin={onBegin} />
    </>
  )
}

// ---------------------------------------------------------------- hero

function Hero({ onBegin, onSample }: { onBegin: () => void; onSample: () => void }) {
  return (
    <section className="relative pt-10 md:pt-16">
      <div className="dot-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
      <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div className="rise min-w-0">
          <span className="inline-flex items-center gap-2 rounded-full bg-saffron-soft px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
            <span className="size-1.5 rounded-full bg-saffron" /> About 1 in 5 PF claims are still rejected
          </span>
          <h1 className="display mt-5 text-[40px] leading-[1.04] text-zinc-900 sm:text-[52px] lg:text-[60px]">
            Check your PF claim before EPFO <span className="grad-text">rejects&nbsp;it.</span>
          </h1>
          <div className="mt-6 flex flex-wrap gap-2">
            <DocChip icon={<IdIcon />} tone="bg-emerald-500" label="Aadhaar" />
            <DocChip icon={<CardIcon />} tone="bg-sky-500" label="PAN" />
            <DocChip icon={<BankIcon />} tone="bg-violet-500" label="Bank" />
            <DocChip icon={<UserIcon />} tone="bg-amber-500" label="UAN profile" />
          </div>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-zinc-600">
            Most rejections are tiny mismatches: a swapped date, an initial, a bank name. PF Ready compares your four records in about 30 seconds and tells you exactly what to fix first. <b className="font-semibold text-zinc-900">Your documents never leave your device.</b>
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button onClick={onBegin} className="px-6 py-3.5 text-base">
              Start free check <ArrowRight />
            </Button>
            <Button variant="dark" onClick={onSample} className="px-5 py-3.5 text-base">
              <span className="flex size-6 items-center justify-center rounded-full bg-white/15">
                <svg viewBox="0 0 24 24" className="ml-0.5 size-3 fill-white">
                  <path d="M7 4v16l13-8z" />
                </svg>
              </span>
              See a sample
            </Button>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2 text-sm text-zinc-500">
            <span>Free · no sign-up · works on</span>
            <span className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <span className="size-4">
                <LaptopIcon />
              </span>
              Laptop
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <span className="size-4">
                <PhoneIcon />
              </span>
              Phone
            </span>
          </div>
        </div>
        <HeroShot />
      </div>
    </section>
  )
}

function DocChip({ icon, tone, label }: { icon: ReactNode; tone: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[13px] font-semibold text-zinc-800 shadow-[0_1px_0_rgba(24,24,27,.04)] ring-1 ring-zinc-200">
      <span className={cx('flex size-5 items-center justify-center rounded-md p-[3px] text-white', tone)}>{icon}</span>
      {label}
    </span>
  )
}

/** A product shot of the result screen, built from real components' look (no images). */
function HeroShot() {
  const rows: [string, string[]][] = [
    ['Name', ['ok', 'ok', 'ok', 'ok']],
    ['Date of birth', ['ok', 'ok', 'na', 'block']],
    ['Bank account', ['na', 'na', 'ok', 'ok']],
    ['Aadhaar', ['ok', 'na', 'na', 'ok']],
  ]
  return (
    <div className="rise-2 relative mx-auto w-full max-w-[560px] lg:mx-0">
      <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[40px] bg-gradient-to-br from-emerald-100 via-teal-50 to-blue-100 opacity-80 blur-2xl" />
      <div className="shot-frame overflow-hidden rounded-2xl bg-white ring-1 ring-zinc-900/10">
        <div className="flex items-center gap-1.5 border-b border-zinc-100 bg-zinc-50 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-rose-300" />
          <span className="size-2.5 rounded-full bg-amber-300" />
          <span className="size-2.5 rounded-full bg-emerald-300" />
          <span className="ml-3 truncate rounded-md bg-white px-2 py-0.5 text-[11px] text-zinc-400 ring-1 ring-zinc-200">pf-ready.web.app</span>
        </div>
        <div className="flex items-center gap-4 px-5 pt-5">
          <MiniRing score={67} />
          <div className="min-w-0">
            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-700">Not ready yet</span>
            <div className="display mt-1.5 text-lg leading-snug text-zinc-900">1 issue would get this claim returned.</div>
          </div>
        </div>
        <table className="mt-4 w-full text-[12px]">
          <thead>
            <tr className="text-left text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              <th className="py-2 pl-5 font-semibold">Field</th>
              <th className="font-semibold">Aadhaar</th>
              <th className="font-semibold">PAN</th>
              <th className="font-semibold">Bank</th>
              <th className="pr-5 font-semibold text-emerald-700">EPFO</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, cells]) => (
              <tr key={label} className={cx('border-t border-zinc-100', cells.includes('block') && 'bg-rose-50/50')}>
                <td className="py-2.5 pl-5 font-semibold text-zinc-700">{label}</td>
                {cells.map((c, i) => (
                  <td key={i} className={cx(i === 3 && 'pr-5')}>
                    <Dot s={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="m-4 rounded-xl bg-rose-50 p-3.5 ring-1 ring-rose-100">
          <div className="text-[13px] font-bold text-rose-800">1 · Day and month are swapped</div>
          <div className="mt-0.5 text-[12px] leading-relaxed text-rose-700">Aadhaar 12-03 · EPFO 03-12. Fix this first: Modify Basic Details, employer approves.</div>
        </div>
      </div>

      {/* Floating proof cards */}
      <div className="rise-3 absolute -top-7 left-6 hidden rounded-xl bg-white px-3 py-2.5 shadow-[0_12px_30px_-10px_rgba(24,24,27,.3)] ring-1 ring-zinc-200 sm:block lg:-left-8">
        <div className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">Aadhaar photo</div>
        <div className="mt-1">
          <SourceBadge source="on_device" ms={2100} />
        </div>
      </div>
      <div className="rise-3 absolute -bottom-20 right-2 hidden max-w-[270px] rounded-xl bg-zinc-900 px-3.5 py-3 text-white shadow-xl sm:block lg:-right-8">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
          <span className="size-3">
            <CloudIcon />
          </span>
          Exactly what the cloud saw
        </div>
        <code className="mt-1.5 block font-mono text-[11px] leading-relaxed text-emerald-300">{'{ "issues": ["DOB_DAY_MONTH_SWAP"] }'}</code>
        <div className="mt-1.5 text-[11px] font-semibold text-emerald-400">Personal fields sent: 0</div>
      </div>
    </div>
  )
}

function MiniRing({ score }: { score: number }) {
  const r = 22
  const c = 2 * Math.PI * r
  return (
    <div className="relative size-16 shrink-0">
      <svg viewBox="0 0 56 56" className="size-full -rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" stroke="#f1f1f4" strokeWidth="6" />
        <circle cx="28" cy="28" r={r} fill="none" stroke="#e11d48" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
      </svg>
      <span className="display absolute inset-0 flex items-center justify-center text-lg text-zinc-900">{score}</span>
    </div>
  )
}

export function Dot({ s }: { s: string }) {
  if (s === 'na') return <span className="text-zinc-300">—</span>
  return (
    <span
      className={cx(
        'inline-flex size-5 items-center justify-center rounded-full p-[4px] text-white',
        s === 'ok' ? 'bg-emerald-500' : s === 'block' ? 'bg-rose-500' : 'bg-amber-500',
      )}
      aria-label={s === 'ok' ? 'match' : s === 'block' ? 'mismatch' : 'check'}
    >
      {s === 'ok' ? <CheckIcon /> : <CrossIcon />}
    </span>
  )
}

// ---------------------------------------------------------------- proof strip

function StatStrip() {
  const stats: [string, string][] = [
    ['7 crore+', 'EPFO members who may need to claim'],
    ['1 in 5', 'PF claims still rejected (Jul 2026)'],
    ['~2 s', 'to read a document on device'],
    ['0', 'personal fields sent to the cloud'],
  ]
  return (
    <section className="mt-20 border-y border-zinc-200 md:mt-24">
      <div className="grid grid-cols-2 divide-zinc-200 md:grid-cols-4 md:divide-x">
        {stats.map(([n, t], i) => (
          <div key={t} className={cx('px-2 py-6 md:px-6', i < 2 && 'border-b border-zinc-200 md:border-b-0')}>
            <div className="display text-3xl text-zinc-900 md:text-4xl">{i === 3 ? <span className="grad-text">{n}</span> : n}</div>
            <div className="mt-1 text-[13px] leading-snug text-zinc-500">{t}</div>
          </div>
        ))}
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- how it works

function SectionTitle({ eyebrow, children, sub }: { eyebrow: string; children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="max-w-3xl">
      <div className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">{eyebrow}</div>
      <h2 className="display mt-3 text-[32px] leading-[1.08] text-zinc-900 md:text-[44px]">{children}</h2>
      {sub && <p className="mt-4 text-[16px] leading-relaxed text-zinc-600">{sub}</p>}
    </div>
  )
}

function HowItWorks() {
  const steps = [
    {
      n: '1',
      title: 'Add four photos',
      text: 'Aadhaar, PAN, bank passbook or cheque, and your UAN profile. Gemini Nano reads each one inside Chrome and fills the fields. You can correct anything.',
      badge: <SourceBadge source="on_device" />,
      icon: <SparkIcon />,
      tone: 'bg-emerald-500',
    },
    {
      n: '2',
      title: 'Plain code compares',
      text: 'Fixed rules check name, date of birth, gender, Aadhaar checksum, PAN, IFSC, bank account, exit date and KYC. The AI never decides your claim.',
      badge: <SourceBadge source="code" />,
      icon: <GearIcon />,
      tone: 'bg-zinc-800',
    },
    {
      n: '3',
      title: 'Fix plan in your language',
      text: 'What to fix first, where on the portal, and who approves it. English on device; தமிழ் and हिन्दी from Gemini in the cloud, which sees only issue codes.',
      badge: <SourceBadge source="in_cloud" />,
      icon: <LangIcon />,
      tone: 'bg-blue-600',
    },
  ]
  return (
    <section id="how" className="scroll-mt-24 pt-20 md:pt-28">
      <SectionTitle eyebrow="How it works" sub="One Firebase AI Logic SDK. Each step runs where it belongs, and the app shows you where.">
        Three steps. <span className="grad-text">Two places to think.</span>
      </SectionTitle>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {steps.map((s) => (
          <div key={s.n} className="rounded-2xl bg-white p-6 ring-1 ring-zinc-200 transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-20px_rgba(24,24,27,.35)]">
            <div className="flex items-center justify-between">
              <span className={cx('flex size-10 items-center justify-center rounded-xl p-2 text-white', s.tone)}>{s.icon}</span>
              <span className="display text-4xl text-zinc-200">{s.n}</span>
            </div>
            <h3 className="display mt-5 text-xl text-zinc-900">{s.title}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-zinc-600">{s.text}</p>
            <div className="mt-4">{s.badge}</div>
          </div>
        ))}
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- where it runs

function WhereItRuns() {
  const rows: { step: string; where: 'device' | 'code' | 'prefer' | 'cloud'; mode: string; offline: boolean; data: string }[] = [
    { step: 'Read the document photos', where: 'device', mode: 'ONLY_ON_DEVICE', offline: true, data: 'Your photos. Never leave the device; no cloud fallback.' },
    { step: 'Compare fields, score, order fixes', where: 'code', mode: 'TypeScript rules', offline: true, data: 'Your fields, on the device.' },
    { step: 'Two-line summary', where: 'prefer', mode: 'PREFER_ON_DEVICE', offline: true, data: 'Issue codes only.' },
    { step: 'Fix plan in Tamil or Hindi', where: 'cloud', mode: 'ONLY_IN_CLOUD', offline: false, data: 'Issue codes + our English template. A guard blocks any name, number or date.' },
  ]
  const WHERE = {
    device: ['On this device', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
    code: ['On this device · code', 'bg-zinc-100 text-zinc-700 ring-zinc-200'],
    prefer: ['Device first, cloud if needed', 'bg-teal-50 text-teal-700 ring-teal-200'],
    cloud: ['Cloud · Gemini', 'bg-blue-50 text-blue-700 ring-blue-200'],
  } as const
  return (
    <section id="privacy" className="scroll-mt-24 pt-20 md:pt-28">
      <SectionTitle
        eyebrow="Hybrid, by design"
        sub={
          <>
            Your Aadhaar, PAN and passbook are the most private documents you own, so the step that reads them is <b className="text-zinc-900">forced</b> on device. The cloud only ever sees issue codes. A privacy receipt in the app proves it.
          </>
        }
      >
        Private where it matters. <span className="grad-text">Cloud where it helps.</span>
      </SectionTitle>

      <div className="mt-10 overflow-hidden rounded-2xl ring-1 ring-zinc-200">
        <div className="hidden grid-cols-[1.3fr_1.1fr_1.6fr_.6fr] gap-4 bg-zinc-50 px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-zinc-400 md:grid">
          <span>Step</span>
          <span>Where it runs</span>
          <span>What it sees</span>
          <span className="text-right">Offline</span>
        </div>
        {rows.map((r) => (
          <div key={r.step} className="grid gap-2 border-t border-zinc-200 px-5 py-4 first:border-t-0 md:grid-cols-[1.3fr_1.1fr_1.6fr_.6fr] md:items-center md:gap-4 md:px-6 md:first:border-t">
            <div>
              <div className="font-semibold text-zinc-900">{r.step}</div>
              <code className="text-[11px] text-zinc-400">{r.mode}</code>
            </div>
            <div>
              <span className={cx('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', WHERE[r.where][1])}>{WHERE[r.where][0]}</span>
            </div>
            <div className="text-[14px] text-zinc-600">{r.data}</div>
            <div className="flex items-center gap-1.5 text-sm font-semibold md:justify-end">
              {r.offline ? (
                <>
                  <span className="size-4 text-emerald-600">
                    <CheckIcon />
                  </span>
                  <span className="text-emerald-700">Works</span>
                </>
              ) : (
                <>
                  <span className="size-4 text-zinc-400">
                    <WifiOffIcon />
                  </span>
                  <span className="text-zinc-500">English shown</span>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 flex items-start gap-2 text-[13px] text-zinc-500">
        <span className="mt-0.5 size-4 shrink-0 text-emerald-600">
          <LockIcon />
        </span>
        Firebase App Check protects the cloud model. Firestore stores only anonymous counts, and its security rule rejects any write whose personal-field count is not 0.
      </p>
    </section>
  )
}

// ---------------------------------------------------------------- samples

function Samples({ onPersona }: { onPersona: (p: Persona) => void }) {
  const tone: Record<Persona['id'], [string, string, string]> = {
    A: ['Ready to claim', 'bg-emerald-50 text-emerald-700', 'from-emerald-500 to-teal-500'],
    B: ['Will be returned', 'bg-rose-50 text-rose-700', 'from-rose-500 to-orange-400'],
    C: ['3 problems', 'bg-amber-50 text-amber-800', 'from-amber-500 to-rose-500'],
  }
  return (
    <section id="samples" className="scroll-mt-24 pt-20 md:pt-28">
      <SectionTitle eyebrow="Try it in 30 seconds" sub="Three fictional workers with SPECIMEN documents. Pick one and watch the whole check run.">
        Meet three workers. <span className="grad-text">One is ready.</span>
      </SectionTitle>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {PERSONAS.map((p) => {
          const [name, short] = p.label.split(' — ')
          const [status, cls, grad] = tone[p.id]
          return (
            <button
              key={p.id}
              onClick={() => onPersona(p)}
              className="group flex flex-col rounded-2xl bg-white p-6 text-left ring-1 ring-zinc-200 transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-20px_rgba(24,24,27,.35)] hover:ring-emerald-300"
            >
              <div className="flex items-center gap-3">
                <span className={cx('display flex size-11 items-center justify-center rounded-full bg-gradient-to-br text-lg text-white', grad)}>{name.charAt(0)}</span>
                <div>
                  <div className="display text-lg text-zinc-900">{name}</div>
                  <div className="text-[13px] text-zinc-500">{short}</div>
                </div>
              </div>
              <p className="mt-4 flex-1 text-[14px] leading-relaxed text-zinc-600">{p.story}</p>
              <div className="mt-5 flex items-center justify-between">
                <span className={cx('rounded-full px-2.5 py-1 text-xs font-bold', cls)}>{status}</span>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 group-hover:gap-2 transition-all">
                  Run check <ArrowRight />
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- devices

function Devices() {
  return (
    <section className="pt-20 md:pt-28">
      <SectionTitle eyebrow="At the desk or on the go" sub="The checks run in your browser on any device. Reading photos with on-device AI needs desktop Chrome today.">
        Your laptop reads. <span className="grad-text">Your phone checks.</span>
      </SectionTitle>
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <DeviceCard
          icon={<LaptopIcon />}
          title="Laptop · Chrome"
          points={['Gemini Nano reads all four photos on the laptop (~2 s each)', 'Checks, score and English plan work offline', 'Best for help desks and e-Sevai centres']}
        />
        <DeviceCard
          icon={<PhoneIcon />}
          title="Phone · any browser"
          points={['Type the fields from your documents (about a minute)', 'The same checks run on your phone; nothing is uploaded', 'Add to home screen; opens offline after the first visit']}
        />
      </div>
    </section>
  )
}

function DeviceCard({ icon, title, points }: { icon: ReactNode; title: string; points: string[] }) {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-zinc-50 to-white p-6 ring-1 ring-zinc-200">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-white p-2 text-emerald-700 ring-1 ring-zinc-200">{icon}</span>
        <h3 className="display text-xl text-zinc-900">{title}</h3>
      </div>
      <ul className="mt-5 space-y-2.5">
        {points.map((p) => (
          <li key={p} className="flex gap-2.5 text-[15px] text-zinc-700">
            <span className="mt-1 size-4 shrink-0 text-emerald-600">
              <CheckIcon />
            </span>
            {p}
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---------------------------------------------------------------- final CTA

function FinalCta({ onBegin }: { onBegin: () => void }) {
  return (
    <section className="pt-20 md:pt-28">
      <div className="relative overflow-hidden rounded-3xl bg-zinc-900 px-6 py-12 text-center md:px-12 md:py-16">
        <div className="pointer-events-none absolute inset-0 opacity-40 [background:radial-gradient(600px_300px_at_20%_0%,#059669_0%,transparent_60%),radial-gradient(600px_300px_at_90%_100%,#2563eb_0%,transparent_60%)]" />
        <div className="relative">
          <h2 className="display text-[32px] leading-[1.08] text-white md:text-[48px]">Check before you claim.</h2>
          <p className="mx-auto mt-4 max-w-xl text-[16px] leading-relaxed text-zinc-300">Thirty seconds now can save weeks of back-and-forth after a rejection.</p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button onClick={onBegin} className="w-full px-6 py-3.5 text-base sm:w-auto">
              Start free check <ArrowRight />
            </Button>
            <a href={REPO} target="_blank" rel="noreferrer" className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3.5 text-base font-semibold text-white ring-1 ring-inset ring-white/25 transition hover:bg-white/10 sm:w-auto">
              View the code
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
