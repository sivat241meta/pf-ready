import type { ReactNode } from "react";
import { PERSONAS, img, personUrl, type Persona } from "../lib/samples";
import { HeroDemo } from "./HeroDemo";
import { Doodle, FloatCard, RotatingBadge, Sparkle } from "./Decor";
import { HybridFlow } from "./HybridFlow";
import { CountUp, Reveal, Swoosh, WordReveal, useScrollFill } from "./motion";
import {
  ArrowRight,
  BankIcon,
  Button,
  CardIcon,
  CheckIcon,
  CrossIcon,
  GearIcon,
  IdIcon,
  LangIcon,
  LaptopIcon,
  LockIcon,
  SourceBadge,
  SparkIcon,
  UserIcon,
  WifiOffIcon,
  cx,
  PlayDot,
  CloudIcon,
  LogoMark,
  AndroidIcon,
  PhoneIcon,
} from "./ui";

const REPO = "https://github.com/sivat241meta/pf-ready";

export function Landing({
  onBegin,
  onPersona,
}: {
  onBegin: () => void;
  onPersona: (p: Persona) => void;
}) {
  return (
    <>
      <Hero onBegin={onBegin} onSample={() => onPersona(PERSONAS[1])} />
      <StatStrip />
      <SeeItWork />
      <Story onBegin={onBegin} />
      <WhatWeCheck />
      <HowItWorks />
      <WhereItRuns />
      <BuiltOnFirebase />
      <Samples onPersona={onPersona} />
      <Devices />
      <FinalCta onBegin={onBegin} />
    </>
  );
}

// ---------------------------------------------------------------- hero

function Hero({
  onBegin,
  onSample,
}: {
  onBegin: () => void;
  onSample: () => void;
}) {
  return (
    <section className="relative pb-6 pt-10 md:pb-10 md:pt-16">
      <div className="wash-hero pointer-events-none absolute -top-px bottom-0 left-1/2 -z-20 w-screen -translate-x-1/2" />
      <div className="dot-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="blob absolute -left-24 top-10 size-[380px] rounded-full bg-amber-200/30 blur-3xl" />
        <div className="blob-slow absolute right-[-120px] top-40 size-[420px] rounded-full bg-blue-200/30 blur-3xl" />
      </div>
      <Sparkle className="left-[46%] top-16 hidden size-5 lg:block" />
      <Sparkle className="left-[2%] top-[62%] hidden size-4 lg:block" color="#138808" delay={1.2} />
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
        <div className="rise min-w-0">
          <span className="inline-flex items-center gap-2 rounded-full bg-saffron-soft px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
            <span className="size-1.5 rounded-full bg-saffron" /> About 1 in 5
            PF claims are still rejected
          </span>
          <h1 className="display mt-5 text-[40px] leading-[1.04] text-zinc-900 sm:text-[52px] lg:text-[60px]">
            Check your PF claim before EPFO{" "}
            <span className="relative inline-block">
              <span className="grad-shimmer">rejects&nbsp;it.</span>
              <Swoosh />
            </span>
          </h1>
          <div className="mt-6 flex flex-wrap gap-2">
            <DocChip
              icon={<IdIcon />}
              tone="bg-emerald-500"
              label="Aadhaar"
              delay={150}
            />
            <DocChip
              icon={<CardIcon />}
              tone="bg-sky-500"
              label="PAN"
              delay={230}
            />
            <DocChip
              icon={<BankIcon />}
              tone="bg-violet-500"
              label="Bank"
              delay={310}
            />
            <DocChip
              icon={<UserIcon />}
              tone="bg-amber-500"
              label="UAN profile"
              delay={390}
            />
          </div>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-zinc-600">
            Most rejections are tiny mismatches: a swapped date, an initial, a
            bank name. PF Ready compares your four records in about 30 seconds
            and tells you exactly what to fix first.{" "}
            <b className="font-semibold text-zinc-900">
              Your documents never leave your device.
            </b>
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button onClick={onBegin} arrow className="px-6 py-3.5 text-base">
              Start free check
            </Button>
            <Button variant="dark" onClick={onSample} className="px-5 py-3.5 text-base">
              <PlayDot />
              See a sample
            </Button>
          </div>
          <button
            onClick={onSample}
            className="group mt-6 flex items-center gap-3 text-left"
          >
            <span className="flex -space-x-2.5">
              {PERSONAS.slice(0, 3).map((p) => (
                <img
                  key={p.id}
                  src={personUrl(p.id)}
                  alt=""
                  className="size-9 rounded-full object-cover ring-2 ring-white transition group-hover:-translate-y-0.5"
                />
              ))}
            </span>
            <span className="text-sm leading-snug text-zinc-600">
              <b className="text-zinc-900">Meena, Arun, Karthik</b> and 2 more
              are waiting.
              <br className="hidden sm:block" /> Try a sample worker in 30
              seconds →
            </span>
          </button>
          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-zinc-500">
            <span>Free · no sign-up · works on</span>
            <PlatformChip icon={<LaptopIcon />} label="Laptop · Chrome" />
            <PlatformChip icon={<AndroidIcon />} label="Android" tone="text-[#3ddc84]" />
            <PlatformChip icon={<PhoneIcon />} label="iPhone" tone="text-zinc-900" />
          </div>
        </div>
        <HeroVisual />
      </div>
    </section>
  );
}

/** Arun (fictional, AI-generated photo) in an oval frame, with floating cards from the real product. */
function HeroVisual() {
  return (
    <div className="rise-2 relative mx-auto w-full min-w-0 max-w-[520px] py-6 lg:mr-0">
      <div className="absolute left-1/2 top-1/2 -z-10 aspect-square w-[92%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-amber-200/70 via-white to-emerald-200/60 shadow-[inset_0_0_80px_rgba(255,255,255,.8)]" />
      <div className="absolute left-1/2 top-1/2 -z-10 aspect-square w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-blue-300/70" />
      <div className="relative mx-auto aspect-[3/4] w-[64%] overflow-hidden rounded-[999px] shadow-[0_40px_80px_-30px_rgba(24,24,27,.55)] ring-8 ring-white">
        <img src={img("/photos/hero-portrait.jpg")} alt="Arun, a fictional factory supervisor, checking his PF claim on his laptop" className="size-full object-cover object-[60%_30%]" />
      </div>

      <FloatCard className="left-0 top-[10%] w-[200px] sm:-left-4">
        <div className="flex items-center gap-2">
          <img src={personUrl("B")} alt="" className="size-7 rounded-full object-cover" />
          <div className="text-[11px] font-bold text-zinc-900">Reading Aadhaar</div>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-emerald-100">
          <div className="bar-fill h-full rounded-full bg-emerald-600" />
        </div>
        <div className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
          <span className="size-3"><LockIcon /></span> On this device · 2.1 s
        </div>
      </FloatCard>

      <FloatCard className="right-0 top-[4%] sm:-right-2" delay={1.1}>
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-full bg-emerald-600 p-1.5 text-white"><LockIcon /></span>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">Sent to cloud</div>
            <div className="display text-lg leading-none text-zinc-900">0 fields</div>
          </div>
        </div>
      </FloatCard>

      <FloatCard className="-right-1 top-[46%] sm:-right-6" delay={2}>
        <div className="flex items-center gap-2.5">
          <div className="relative size-11">
            <svg viewBox="0 0 44 44" className="size-full -rotate-90">
              <circle cx="22" cy="22" r="17" fill="none" stroke="#f1f1f4" strokeWidth="5" />
              <circle cx="22" cy="22" r="17" fill="none" stroke="#e11d48" strokeWidth="5" strokeLinecap="round" strokeDasharray={2 * Math.PI * 17} strokeDashoffset={2 * Math.PI * 17 * 0.25} />
            </svg>
            <span className="display absolute inset-0 flex items-center justify-center text-[13px] text-zinc-900">75</span>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wide text-rose-600">Not ready yet</div>
            <div className="text-[12px] font-bold text-zinc-900">1 issue found</div>
          </div>
        </div>
      </FloatCard>

      <FloatCard className="bottom-[6%] left-[2%] max-w-[230px] sm:-left-6" delay={0.6}>
        <div className="flex items-start gap-2">
          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-rose-500 p-1 text-white"><CrossIcon /></span>
          <div>
            <div className="text-[12px] font-bold text-zinc-900">Day and month swapped</div>
            <div className="font-mono text-[10px] text-zinc-500">Aadhaar 12-03 · EPFO 03-12</div>
          </div>
        </div>
      </FloatCard>

      <FloatCard className="bottom-[2%] right-[4%]" delay={1.6}>
        <div className="flex items-center gap-2 text-[12px] font-semibold text-zinc-800">
          <span className="flex size-6 items-center justify-center rounded-full bg-blue-600 p-1 text-white"><LangIcon /></span>
          <span className="lang-ta leading-none">தமிழ் fix plan</span>
        </div>
      </FloatCard>

      <Doodle className="-left-16 top-[48%] hidden h-16 w-24 lg:block" />
      <Sparkle className="right-[18%] top-[30%] size-4" color="#1a3f94" delay={0.8} />
    </div>
  );
}

/** The live, auto-playing product demo, with what to notice beside it. */
function SeeItWork() {
  const points: [ReactNode, string, string][] = [
    [<SparkIcon key="a" />, "Reads on your laptop", "Gemini Nano turns each photo into fields inside Chrome. Nothing is uploaded."],
    [<GearIcon key="b" />, "Code decides", "Fixed rules compare every field and find the mismatch. The AI never decides."],
    [<LangIcon key="c" />, "Your language", "A fix plan in English and 7 Indian languages, written from an issue code only."],
    [<LockIcon key="d" />, "Proof on screen", "A receipt and a live network check show what left the device: nothing personal."],
  ];
  return (
    <section className="relative pt-20 md:pt-28">
      <div className="wash-soft pointer-events-none absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2" />
      <div className="grid items-center gap-12 py-4 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <div>
          <SectionTitle eyebrow="See it work" title="Thirty seconds." accent="Start to finish." sub="This is the real product on a sample worker, playing on its own. Pause it, or jump to any step." />
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {points.map(([icon, t, d], i) => (
              <Reveal key={t} delay={i * 80}>
                <li className="flex h-full gap-3 rounded-2xl bg-white p-4 ring-1 ring-zinc-200 transition hover:-translate-y-0.5 hover:shadow-md">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 p-2 text-emerald-700 ring-1 ring-emerald-200">{icon}</span>
                  <span>
                    <span className="block text-[14px] font-bold text-zinc-900">{t}</span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-zinc-600">{d}</span>
                  </span>
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
        <Reveal delay={120}>
          <HeroDemo />
        </Reveal>
      </div>
    </section>
  );
}

function PlatformChip({ icon, label, tone = "text-emerald-700" }: { icon: ReactNode; label: string; tone?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[13px] font-semibold text-zinc-800 shadow-[0_1px_0_rgba(24,24,27,.04)] ring-1 ring-zinc-200">
      <span className={cx("size-4", tone)}>{icon}</span>
      {label}
    </span>
  );
}

function DocChip({
  icon,
  tone,
  label,
  delay = 0,
}: {
  icon: ReactNode;
  tone: string;
  label: string;
  delay?: number;
}) {
  return (
    <span
      style={{ animationDelay: `${delay}ms` }}
      className="pop inline-flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[13px] font-semibold text-zinc-800 shadow-[0_1px_0_rgba(24,24,27,.04)] ring-1 ring-zinc-200"
    >
      <span
        className={cx(
          "flex size-5 items-center justify-center rounded-md p-[3px] text-white",
          tone,
        )}
      >
        {icon}
      </span>
      {label}
    </span>
  );
}

export function Dot({ s }: { s: string }) {
  if (s === "na") return <span className="text-zinc-300">—</span>;
  return (
    <span
      className={cx(
        "inline-flex size-5 items-center justify-center rounded-full p-[4px] text-white",
        s === "ok"
          ? "bg-emerald-500"
          : s === "block"
            ? "bg-rose-500"
            : "bg-amber-500",
      )}
      aria-label={s === "ok" ? "match" : s === "block" ? "mismatch" : "check"}
    >
      {s === "ok" ? <CheckIcon /> : <CrossIcon />}
    </span>
  );
}

// ---------------------------------------------------------------- proof strip

function StatStrip() {
  const stats: [ReactNode, string][] = [
    [
      <CountUp key="a" to={7} suffix=" crore+" />,
      "EPFO members who may need to claim",
    ],
    [
      "1 in 5",
      "PF claims still rejected (Jul 2026)",
    ],
    [
      <CountUp key="c" to={2.1} decimals={1} prefix="~" suffix=" s" />,
      "to read a document on device",
    ],
    ["0", "personal fields sent to the cloud"],
  ];
  return (
    <section className="mt-20 border-y border-zinc-200 md:mt-24">
      <div className="grid grid-cols-2 divide-zinc-200 md:grid-cols-4 md:divide-x">
        {stats.map(([n, t], i) => (
          <div
            key={t}
            className={cx(
              "px-2 py-6 md:px-6",
              i < 2 && "border-b border-zinc-200 md:border-b-0",
            )}
          >
            <div className="display text-3xl text-zinc-900 md:text-4xl">
              {i === 3 ? <span className="grad-text">{n}</span> : n}
            </div>
            <div className="mt-1 text-[13px] leading-snug text-zinc-500">
              {t}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- story

function Story({ onBegin }: { onBegin: () => void }) {
  return (
    <section className="relative pt-20 md:pt-28">
      <Sparkle className="left-[6%] top-24 size-5" color="#ff9933" />
      <Sparkle className="right-[4%] top-[55%] size-4" color="#138808" delay={1.4} />
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)_minmax(0,.8fr)] lg:gap-10">
        <Reveal className="order-2 lg:order-1">
          <div className="relative mx-auto w-[78%] max-w-[300px] lg:w-full">
            <div className="absolute -inset-3 -z-10 rounded-[999px] bg-gradient-to-b from-amber-100 to-transparent" />
            <img src={img("/photos/hero-wide.jpg")} alt="Arun, a fictional factory supervisor, at his desk at home" className="aspect-[3/4] w-full rounded-[999px] object-cover object-[62%_40%] shadow-[0_30px_60px_-28px_rgba(24,24,27,.55)]" />
            <div className="absolute -bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-white px-3 py-1.5 shadow-lg ring-1 ring-zinc-200">
              <span className="flex size-5 items-center justify-center rounded-full bg-emerald-600 p-[3px] text-white"><CheckIcon /></span>
              <span className="text-[12px] font-semibold text-zinc-800">Caught before filing</span>
            </div>
          </div>
        </Reveal>
        <Reveal className="order-1 text-center lg:order-2" delay={100}>
          <RotatingBadge text="CHECK BEFORE YOU CLAIM • PF READY • " className="mx-auto">
            <span className="flex size-11 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg">
              <span className="size-5"><LockIcon /></span>
            </span>
          </RotatingBadge>
          <div className="mt-6 text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Why it matters</div>
          <WordReveal text="Arun's claim came back." accent="For a date typo." className="display mt-3 text-[32px] leading-[1.08] text-zinc-900 md:text-[42px]" />
          <p className="mx-auto mt-4 max-w-xl text-[16px] leading-relaxed text-zinc-600">
            A PF withdrawal is often the money a worker needs between jobs, for a wedding or a hospital bill. EPFO tells you about a mismatch only <b className="text-zinc-900">after</b> the claim fails, and fixing it through the employer can take weeks.
          </p>
          <Button onClick={onBegin} arrow className="mt-7 px-6 py-3 text-base">
            Check yours in 30 seconds
          </Button>
        </Reveal>
        <Reveal className="order-3" delay={200}>
          <div className="relative mx-auto w-[78%] max-w-[300px] lg:w-full">
            <div className="absolute -inset-3 -z-10 rounded-[999px] bg-gradient-to-b from-emerald-100 to-transparent" />
            <img src={img("/photos/helpdesk.jpg")} alt="A help-centre operator checking a worker's documents on a laptop (fictional, AI-generated)" className="aspect-[3/4] w-full rounded-[999px] object-cover object-[38%_50%] shadow-[0_30px_60px_-28px_rgba(24,24,27,.55)]" />
            <div className="absolute -bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-white px-3 py-1.5 shadow-lg ring-1 ring-zinc-200">
              <span className="flex size-5 items-center justify-center rounded-full bg-blue-600 p-[3px] text-white"><LaptopIcon /></span>
              <span className="text-[12px] font-semibold text-zinc-800">Help desks, e-Sevai centres</span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- what we check

function WhatWeCheck() {
  const cards = [
    { tone: "pastel-saffron", icon: <UserIcon />, chip: "bg-amber-500", title: "Name, date & gender", text: "Against Aadhaar, including a day/month swap and initials written differently." },
    { tone: "pastel-green", icon: <IdIcon />, chip: "bg-emerald-600", title: "Aadhaar & PAN", text: "Verhoeff checksum, the Aadhaar linked in EPFO, PAN format and type." },
    { tone: "pastel-navy", icon: <BankIcon />, chip: "bg-blue-600", title: "Bank & IFSC", text: "Account in the member's own name, the same account and IFSC as EPFO." },
    { tone: "pastel-lilac", icon: <CheckIcon />, chip: "bg-violet-600", title: "Exit date & KYC", text: "Exit date marked by the employer, bank KYC approved, before you file." },
  ];
  return (
    <section className="relative pt-20 md:pt-28">
      <div className="mx-auto max-w-3xl text-center">
        <SectionTitle eyebrow="What it checks" title="Every mismatch that" accent="gets claims returned." sub="Fixed rules from public EPFO, UIDAI and Income Tax guidance. Each check is a line of code you can read, not a guess." />
      </div>
      <div className="mt-10 grid gap-0 overflow-hidden rounded-3xl ring-1 ring-zinc-900/5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c, i) => (
          <Reveal key={c.title} delay={i * 90}>
            <div className={cx("group flex h-full flex-col items-center px-6 py-9 text-center transition duration-300 hover:-translate-y-1", c.tone)}>
              <span className={cx("flex size-16 items-center justify-center rounded-2xl p-4 text-white shadow-lg ring-4 ring-white/70 transition duration-300 group-hover:rotate-6 group-hover:scale-105", c.chip)}>{c.icon}</span>
              <h3 className="display mt-5 text-lg text-zinc-900">{c.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-zinc-700">{c.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- how it works

function SectionTitle({ eyebrow, title, accent, sub }: { eyebrow: string; title: string; accent: string; sub?: ReactNode }) {
  return (
    <div className="max-w-3xl">
      <Reveal>
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
          <span className="h-px w-6 bg-emerald-600" />
          {eyebrow}
        </div>
      </Reveal>
      <WordReveal text={title} accent={accent} className="display mt-3 text-[32px] leading-[1.08] text-zinc-900 md:text-[44px]" />
      {sub && (
        <Reveal delay={150}>
          <p className="mt-4 text-[16px] leading-relaxed text-zinc-600">{sub}</p>
        </Reveal>
      )}
    </div>
  );
}

function HowItWorks() {
  const steps = [
    { n: "01", title: "Add four photos", text: "Aadhaar, PAN, bank passbook or cheque, and your UAN profile. Gemini Nano reads each one inside Chrome and fills the fields. You can correct anything.", badge: <SourceBadge source="on_device" />, tone: "bg-emerald-500" },
    { n: "02", title: "Plain code compares", text: "Fixed rules check name, date of birth, gender, Aadhaar checksum, PAN, IFSC, bank account, exit date and KYC. The AI never decides your claim.", badge: <SourceBadge source="code" />, tone: "bg-zinc-800" },
    { n: "03", title: "Fix plan in your language", text: "What to fix first, where on the portal, and who approves it. English on device; தமிழ், हिन्दी, తెలుగు, ಕನ್ನಡ, മലയാളം, मराठी and বাংলা from Gemini in the cloud, which sees only issue codes.", badge: <SourceBadge source="in_cloud" />, tone: "bg-blue-600" },
    { n: "04", title: "Proof, not promises", text: "A privacy receipt lists where every step ran, and a live network check shows that none of your values left the device.", badge: <SourceBadge source="on_device" />, tone: "bg-saffron" },
  ];
  const [line, fill] = useScrollFill<HTMLOListElement>();
  return (
    <section id="how" className="scroll-mt-24 pt-20 md:pt-28">
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <Reveal className="order-2 lg:order-1">
          <ProcessVisual />
        </Reveal>
        <div className="order-1 lg:order-2">
          <SectionTitle
            eyebrow="How it works"
            title="Four steps."
            accent="Two places to think."
            sub="One Firebase AI Logic SDK. Each step runs where it belongs, and the app shows you where."
          />
          <ol ref={line} className="relative mt-8 space-y-6">
            <span className="absolute bottom-3 left-[17px] top-3 w-0.5 rounded-full bg-zinc-200" aria-hidden />
            <span className="absolute left-[17px] top-3 w-0.5 origin-top rounded-full bg-gradient-to-b from-emerald-500 via-blue-500 to-saffron" style={{ height: `calc((100% - 24px) * ${fill})` }} aria-hidden />
            {steps.map((st, i) => {
              const on = fill >= i / steps.length;
              return (
                <li key={st.n} className="relative flex gap-4">
                  <span className={cx("relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ring-4 ring-white transition-all duration-500", on ? cx(st.tone, "scale-100 text-white") : "scale-90 bg-zinc-100 text-zinc-400")}>{st.n}</span>
                  <div className={cx("transition-opacity duration-500", on ? "opacity-100" : "opacity-50")}>
                    <h3 className="display text-lg text-zinc-900">{st.title}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-zinc-600">{st.text}</p>
                    <div className="mt-2">{st.badge}</div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** Floating status chips around a sample document, in the style of a product illustration. */
function ProcessVisual() {
  return (
    <div className="relative mx-auto aspect-[5/4] w-full max-w-[560px]">
      <div className="absolute inset-[8%] rounded-[36px] bg-gradient-to-br from-emerald-50 via-white to-blue-50 ring-1 ring-zinc-200/70" />
      <div className="absolute left-1/2 top-1/2 w-[64%] -translate-x-1/2 -translate-y-1/2 -rotate-3">
        <img src={img("/specimens/B-aadhaar.jpg")} alt="Specimen ID card used in the demo" className="w-full rounded-2xl shadow-[0_30px_60px_-24px_rgba(24,24,27,.5)]" />
      </div>
      <div className="float-y absolute left-0 top-[10%] flex items-center gap-2.5 rounded-xl bg-white px-3 py-2.5 shadow-lg ring-1 ring-zinc-200">
        <span className="flex size-7 items-center justify-center rounded-full bg-emerald-500 p-1.5 text-white">
          <SparkIcon />
        </span>
        <div>
          <div className="text-[12px] font-semibold text-zinc-800">Reading on this device</div>
          <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-emerald-100">
            <div className="bar-fill h-full rounded-full bg-emerald-500" />
          </div>
        </div>
      </div>
      <div className="float-y absolute right-0 top-[18%] flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-lg ring-1 ring-zinc-200 [animation-delay:1.2s]">
        <span className="flex size-7 items-center justify-center rounded-full bg-zinc-800 p-1.5 text-white">
          <GearIcon />
        </span>
        <span className="text-[12px] font-semibold text-zinc-800">Checked in code ✓</span>
      </div>
      <div className="float-y absolute bottom-[12%] left-[4%] flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-lg ring-1 ring-zinc-200 [animation-delay:2.1s]">
        <span className="flex size-7 items-center justify-center rounded-full bg-saffron p-1.5 text-white">
          <LockIcon />
        </span>
        <span className="text-[12px] font-semibold text-zinc-800">
          Sent to cloud: <b className="font-mono text-emerald-700">0</b>
        </span>
      </div>
      <div className="float-y absolute bottom-[4%] right-[2%] flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-lg ring-1 ring-zinc-200 [animation-delay:.6s]">
        <span className="flex size-7 items-center justify-center rounded-full bg-blue-600 p-1.5 text-white">
          <LangIcon />
        </span>
        <span className="lang-ta text-[12px] font-semibold leading-none text-zinc-800">தமிழ் fix plan</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- where it runs

function WhereItRuns() {
  const rows: {
    step: string;
    where: "device" | "code" | "prefer" | "cloud";
    mode: string;
    offline: boolean;
    data: string;
  }[] = [
    {
      step: "Read the document photos",
      where: "device",
      mode: "ONLY_ON_DEVICE",
      offline: true,
      data: "Your photos. Never leave the device; no cloud fallback.",
    },
    {
      step: "Compare fields, score, order fixes",
      where: "code",
      mode: "TypeScript rules",
      offline: true,
      data: "Your fields, on the device.",
    },
    {
      step: "Two-line summary",
      where: "prefer",
      mode: "PREFER_ON_DEVICE",
      offline: true,
      data: "Issue codes only.",
    },
    {
      step: "Fix plan in an Indian language",
      where: "cloud",
      mode: "ONLY_IN_CLOUD",
      offline: false,
      data: "Issue codes + our English template. A guard blocks any name, number or date.",
    },
    {
      step: "Request letter to your employer",
      where: "cloud",
      mode: "ONLY_IN_CLOUD, then filled on device",
      offline: false,
      data: "Cloud writes it from issue codes with blanks; this device fills in your name, UAN and dates.",
    },
  ];
  const WHERE = {
    device: [
      "On this device",
      "bg-emerald-50 text-emerald-700 ring-emerald-200",
    ],
    code: ["On this device · code", "bg-zinc-100 text-zinc-700 ring-zinc-200"],
    prefer: [
      "Device first, cloud if needed",
      "bg-teal-50 text-teal-700 ring-teal-200",
    ],
    cloud: ["Cloud · Gemini", "bg-blue-50 text-blue-700 ring-blue-200"],
  } as const;
  return (
    <section id="privacy" className="scroll-mt-24 pt-20 md:pt-28">
      <SectionTitle
        eyebrow="Hybrid, by design"
        sub={
          <>
            Your Aadhaar, PAN and passbook are the most private documents you
            own, so the step that reads them is{" "}
            <b className="text-zinc-900">forced</b> on device. The cloud only
            ever sees issue codes. A privacy receipt in the app proves it.
          </>
        }
        title="Private where it matters."
        accent="Cloud where it helps."
      />

      <Reveal className="mt-10">
        <HybridFlow />
      </Reveal>
      <Reveal className="mt-6 overflow-hidden rounded-2xl ring-1 ring-zinc-200">
        <div className="hidden grid-cols-[1.3fr_1.1fr_1.6fr_.6fr] gap-4 bg-zinc-50 px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-zinc-400 md:grid">
          <span>Step</span>
          <span>Where it runs</span>
          <span>What it sees</span>
          <span className="text-right">Offline</span>
        </div>
        {rows.map((r) => (
          <div
            key={r.step}
            className="grid gap-2 border-t border-zinc-200 px-5 py-4 first:border-t-0 md:grid-cols-[1.3fr_1.1fr_1.6fr_.6fr] md:items-center md:gap-4 md:px-6 md:first:border-t"
          >
            <div>
              <div className="font-semibold text-zinc-900">{r.step}</div>
              <code className="text-[11px] text-zinc-400">{r.mode}</code>
            </div>
            <div>
              <span
                className={cx(
                  "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
                  WHERE[r.where][1],
                )}
              >
                {WHERE[r.where][0]}
              </span>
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
      </Reveal>
      <p className="mt-4 flex items-start gap-2 text-[13px] text-zinc-500">
        <span className="mt-0.5 size-4 shrink-0 text-emerald-600">
          <LockIcon />
        </span>
        Firebase App Check protects the cloud model. Firestore stores only
        anonymous counts, and its security rule rejects any write whose
        personal-field count is not 0.
      </p>
    </section>
  );
}

// ---------------------------------------------------------------- built on Firebase

const FIREBASE = [
  { name: "Firebase AI Logic", note: "one SDK, three inference modes", tone: "emerald" },
  { name: "Gemini Nano in Chrome", note: "reads documents on device", tone: "teal" },
  { name: "Gemini in the cloud", note: "plans in 7 Indian languages", tone: "blue" },
  { name: "App Check", note: "reCAPTCHA Enterprise", tone: "saffron" },
  { name: "Remote Config", note: "model and rules version", tone: "emerald" },
  { name: "Authentication", note: "anonymous, no sign-up", tone: "blue" },
  { name: "Cloud Firestore", note: "counts only, rule-enforced", tone: "saffron" },
  { name: "Hosting", note: "fast, offline-ready", tone: "teal" },
] as const;
const TONE: Record<string, [string, string]> = {
  emerald: ["ring-emerald-300", "bg-emerald-50 text-emerald-700"],
  teal: ["ring-teal-300", "bg-teal-50 text-teal-700"],
  blue: ["ring-blue-300", "bg-blue-50 text-blue-700"],
  saffron: ["ring-amber-300", "bg-amber-50 text-amber-800"],
};

function BuiltOnFirebase() {
  return (
    <section id="firebase" className="scroll-mt-24 pt-20 md:pt-28">
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <SectionTitle
            eyebrow="Built on Firebase"
            title="Everything a check needs."
            accent="Nothing it doesn't."
            sub="Every Firebase product here has one job, and none of them ever receives your documents."
          />
          <div className="mt-8 grid gap-2.5 sm:grid-cols-2">
            {FIREBASE.map((f, i) => (
              <Reveal key={f.name} delay={i * 50}>
                <div className={cx("flex h-full items-center gap-3 rounded-xl bg-white px-3 py-2.5 ring-1 transition hover:-translate-y-0.5 hover:shadow-md", TONE[f.tone][0])}>
                  <span className={cx("flex size-7 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold", TONE[f.tone][1])}>{String(i + 1).padStart(2, "0")}</span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-semibold text-zinc-900">{f.name}</span>
                    <span className="block truncate text-[12px] text-zinc-500">{f.note}</span>
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
        <Reveal delay={150}>
          <Orbit />
        </Reveal>
      </div>
    </section>
  );
}

function Orbit() {
  const inner = [
    { label: "Gemini Nano", icon: <SparkIcon />, tone: "bg-emerald-500" },
    { label: "AI Logic", icon: <span className="font-mono text-[10px] font-bold">AI</span>, tone: "bg-teal-600" },
    { label: "App Check", icon: <LockIcon />, tone: "bg-amber-500" },
  ];
  const outer = [
    { label: "Gemini cloud", icon: <CloudIcon />, tone: "bg-blue-600" },
    { label: "Firestore", icon: <span className="font-mono text-[10px] font-bold">DB</span>, tone: "bg-amber-600" },
    { label: "Auth", icon: <UserIcon />, tone: "bg-indigo-600" },
    { label: "Remote Config", icon: <GearIcon />, tone: "bg-emerald-600" },
    { label: "Hosting", icon: <span className="font-mono text-[10px] font-bold">www</span>, tone: "bg-zinc-800" },
  ];
  const ring = (items: typeof inner, radius: number, spin: string, counter: string) => (
    <div className={cx("absolute inset-0", spin)}>
      {items.map((it, i) => {
        const a = (i / items.length) * 2 * Math.PI - Math.PI / 2;
        return (
          <div key={it.label} className="absolute" style={{ left: `${50 + radius * Math.cos(a)}%`, top: `${50 + radius * Math.sin(a)}%`, transform: "translate(-50%,-50%)" }}>
            <div className={cx("flex flex-col items-center gap-1", counter)}>
              <span className={cx("flex size-10 items-center justify-center rounded-xl p-2 text-white shadow-lg ring-4 ring-white", it.tone)}>{it.icon}</span>
              <span className="whitespace-nowrap rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700 shadow-sm ring-1 ring-zinc-200">{it.label}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[460px]">
      <div className="absolute inset-[6%] rounded-full border border-dashed border-blue-200" />
      <div className="absolute inset-[24%] rounded-full border border-dashed border-emerald-300" />
      <div className="absolute inset-[38%] rounded-full bg-gradient-to-br from-emerald-100 to-blue-100 blur-xl" />
      {ring(outer, 44, "orbit-slow", "orbit-slow-rev")}
      {ring(inner, 26, "orbit-rev", "orbit")}
      <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5">
        <div className="rounded-2xl bg-white p-2 shadow-xl ring-1 ring-zinc-200">
          <LogoMark className="size-14" />
        </div>
        <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-zinc-800 shadow-sm ring-1 ring-zinc-200">PF Ready</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- samples

const ORDER = (['A', 'D', 'B', 'C', 'E'] as const).map((id) => PERSONAS.find((p) => p.id === id)!);

function Samples({ onPersona }: { onPersona: (p: Persona) => void }) {
  const tone: Record<Persona["id"], [string, string, string]> = {
    A: [
      "Ready to claim",
      "bg-emerald-50 text-emerald-700",
      "from-emerald-500 to-teal-500",
    ],
    B: [
      "Will be returned",
      "bg-rose-50 text-rose-700",
      "from-rose-500 to-orange-400",
    ],
    C: [
      "3 problems",
      "bg-amber-50 text-amber-800",
      "from-amber-500 to-rose-500",
    ],
    D: [
      "Ready to claim",
      "bg-emerald-50 text-emerald-700",
      "from-emerald-500 to-teal-500",
    ],
    E: [
      "3 problems",
      "bg-rose-50 text-rose-700",
      "from-rose-500 to-amber-500",
    ],
  };
  return (
    <section id="samples" className="scroll-mt-24 pt-20 md:pt-28">
      <SectionTitle
        eyebrow="Try it in 30 seconds"
        sub="Five fictional workers with SPECIMEN documents: two whose records all match, three with different problems. Pick one and watch the whole check run."
        title="Meet five workers."
        accent="Two are ready."
      />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ORDER.map((p, i) => {
          const [name, short] = p.label.split(" — ");
          const [status, cls] = tone[p.id];
          return (
            <Reveal key={p.id} delay={i * 120}>
              <button
                onClick={() => onPersona(p)}
                className="group flex h-full w-full flex-col rounded-2xl bg-white p-6 text-left ring-1 ring-zinc-200 transition hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgba(24,24,27,.35)] hover:ring-emerald-300"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={personUrl(p.id)}
                    alt={`${name}, fictional sample worker`}
                    className="size-14 rounded-full object-cover ring-2 ring-white shadow-md transition group-hover:scale-105"
                  />
                  <div>
                    <div className="display text-lg text-zinc-900">{name}</div>
                    <div className="text-[13px] text-zinc-500">{short}</div>
                  </div>
                </div>
                <p className="mt-4 flex-1 text-[14px] leading-relaxed text-zinc-600">
                  {p.story}
                </p>
                <div className="mt-5 flex items-center justify-between">
                  <span
                    className={cx(
                      "rounded-full px-2.5 py-1 text-xs font-bold",
                      cls,
                    )}
                  >
                    {status}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 group-hover:gap-2 transition-all">
                    Run check <ArrowRight />
                  </span>
                </div>
              </button>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- devices

function Devices() {
  return (
    <section className="pt-20 md:pt-28">
      <SectionTitle
        eyebrow="At the desk or on the go"
        sub="The checks run in your browser on any device. Reading photos with on-device AI needs desktop Chrome today."
        title="Your laptop reads."
        accent="Your phone checks."
      />
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <Reveal>
          <DeviceCard
            icon={<LaptopIcon />}
            photo={img("/photos/helpdesk.jpg")}
            alt="A help-centre operator using a laptop to help an older worker with his documents (fictional, AI-generated)"
            title="Laptop · Chrome"
            points={[
              "Gemini Nano reads all four photos on the laptop (~2 s each)",
              "Checks, score and English plan work offline",
              "Built for help desks and e-Sevai centres that file for workers",
            ]}
          />
        </Reveal>
        <Reveal delay={120}>
          <DeviceCard
            icon={
              <span className="flex items-center gap-0.5">
                <span className="size-4 text-[#3ddc84]"><AndroidIcon /></span>
                <span className="size-4 text-zinc-900"><PhoneIcon /></span>
              </span>
            }
            photo={img("/photos/phone.jpg")}
            alt="A worker's hands holding a phone above a passbook and an ID card (fictional, AI-generated)"
            title="Android & iPhone"
            points={[
              "Type the fields from your documents (about a minute)",
              "The same checks run on your phone; nothing is uploaded",
              "Add to home screen; opens offline after the first visit",
            ]}
          />
        </Reveal>
      </div>
    </section>
  );
}

function DeviceCard({ icon, title, points, photo, alt }: { icon: ReactNode; title: string; points: string[]; photo: string; alt: string }) {
  return (
    <div className="group h-full overflow-hidden rounded-2xl bg-gradient-to-br from-zinc-50 to-white ring-1 ring-zinc-200">
      <div className="overflow-hidden">
        <img src={photo} alt={alt} loading="lazy" className="aspect-[16/9] w-full object-cover transition duration-700 group-hover:scale-[1.03]" />
      </div>
      <div className="p-6">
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
    </div>
  );
}

// ---------------------------------------------------------------- final CTA

function FinalCta({ onBegin }: { onBegin: () => void }) {
  return (
    <Reveal className="pt-20 md:pt-28">
      <div className="relative overflow-hidden rounded-3xl bg-zinc-900 px-6 py-12 text-center md:px-12 md:py-16">
        <div className="pointer-events-none absolute inset-0 opacity-40 [background:radial-gradient(600px_300px_at_15%_0%,#ff9933_0%,transparent_60%),radial-gradient(600px_300px_at_90%_100%,#138808_0%,transparent_60%)]" />
        <div className="relative">
          <h2 className="display text-[32px] leading-[1.08] text-white md:text-[48px]">
            Check before you claim.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[16px] leading-relaxed text-zinc-300">
            Thirty seconds now can save weeks of back-and-forth after a
            rejection.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button onClick={onBegin} arrow className="w-full px-6 py-3.5 text-base sm:w-auto">
              Start free check
            </Button>
            <a
              href={REPO}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3.5 text-base font-semibold text-white ring-1 ring-inset ring-white/25 transition hover:bg-white/10 sm:w-auto"
            >
              View the code
            </a>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
