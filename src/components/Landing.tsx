import type { ReactNode } from "react";
import { PERSONAS, personUrl, type Persona } from "../lib/samples";
import { HeroDemo } from "./HeroDemo";
import { HybridFlow } from "./HybridFlow";
import { CountUp, Reveal } from "./motion";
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
  PhoneIcon,
  SourceBadge,
  SparkIcon,
  UserIcon,
  WifiOffIcon,
  cx,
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
      <Story onBegin={onBegin} />
      <HowItWorks />
      <WhereItRuns />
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
    <section className="relative pt-10 md:pt-16">
      <div className="dot-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
      <div className="pointer-events-none absolute inset-0 -z-20 overflow-hidden">
        <div className="blob absolute -left-24 top-10 size-[380px] rounded-full bg-emerald-200/40 blur-3xl" />
        <div className="blob-slow absolute right-[-120px] top-40 size-[420px] rounded-full bg-blue-200/40 blur-3xl" />
      </div>
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
        <div className="rise min-w-0">
          <span className="inline-flex items-center gap-2 rounded-full bg-saffron-soft px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
            <span className="size-1.5 rounded-full bg-saffron" /> About 1 in 5
            PF claims are still rejected
          </span>
          <h1 className="display mt-5 text-[40px] leading-[1.04] text-zinc-900 sm:text-[52px] lg:text-[60px]">
            Check your PF claim before EPFO{" "}
            <span className="grad-shimmer">rejects&nbsp;it.</span>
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
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button onClick={onBegin} className="px-6 py-3.5 text-base">
              Start free check <ArrowRight />
            </Button>
            <Button
              variant="dark"
              onClick={onSample}
              className="px-5 py-3.5 text-base"
            >
              <span className="flex size-6 items-center justify-center rounded-full bg-white/15">
                <svg viewBox="0 0 24 24" className="ml-0.5 size-3 fill-white">
                  <path d="M7 4v16l13-8z" />
                </svg>
              </span>
              See a sample
            </Button>
          </div>
          <button
            onClick={onSample}
            className="group mt-6 flex items-center gap-3 text-left"
          >
            <span className="flex -space-x-2.5">
              {PERSONAS.map((p) => (
                <img
                  key={p.id}
                  src={personUrl(p.id)}
                  alt=""
                  className="size-9 rounded-full object-cover ring-2 ring-white transition group-hover:-translate-y-0.5"
                />
              ))}
            </span>
            <span className="text-sm leading-snug text-zinc-600">
              <b className="text-zinc-900">Meena, Arun and Karthik</b> are
              waiting.
              <br className="hidden sm:block" /> Try a sample worker in 30
              seconds →
            </span>
          </button>
          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-zinc-500">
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
        <HeroVisual />
      </div>
    </section>
  );
}

/** The live product demo, with Arun (fictional, AI-generated photo) telling why it matters. */
function HeroVisual() {
  return (
    <div className="relative mx-auto w-full min-w-0 max-w-[580px] pt-10 lg:mx-0 lg:pt-6">
      <HeroDemo />
      <div className="pop absolute -top-1 right-2 z-20 flex max-w-[300px] items-center gap-2.5 rounded-2xl bg-white py-2 pl-2 pr-3.5 shadow-[0_14px_34px_-12px_rgba(24,24,27,.4)] ring-1 ring-zinc-200 [animation-delay:700ms] sm:-right-6 lg:-top-6">
        <img src="/people/B.jpg" alt="Arun, a fictional sample worker" className="size-11 shrink-0 rounded-full object-cover object-top ring-2 ring-white" />
        <div className="text-[12px] leading-snug text-zinc-700">
          <span className="font-bold text-zinc-900">Arun, 35:</span> “My claim came back for a swapped birth date.”
        </div>
      </div>
    </div>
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
      <CountUp key="b" to={5} prefix="1 in " ms={900} />,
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
    <section className="pt-20 md:pt-28">
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
        <Reveal>
          <div className="relative">
            <img src="/photos/hero-wide.jpg" alt="Arun, a fictional factory supervisor, at his desk at home with his laptop, passbook and ID card" className="aspect-[16/10] w-full rounded-[28px] object-cover shadow-[0_30px_70px_-30px_rgba(24,24,27,.45)]" />
            <div className="absolute -bottom-5 left-5 flex items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-lg ring-1 ring-zinc-200">
              <span className="flex size-7 items-center justify-center rounded-full bg-emerald-500 p-1.5 text-white">
                <CheckIcon />
              </span>
              <span className="text-[13px] font-semibold text-zinc-800">Caught before filing · 30 seconds</span>
            </div>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Why it matters</div>
          <h2 className="display mt-3 text-[32px] leading-[1.08] text-zinc-900 md:text-[42px]">
            Arun's claim came back. <span className="grad-text">For a date typo.</span>
          </h2>
          <p className="mt-4 text-[16px] leading-relaxed text-zinc-600">
            A PF withdrawal is often the money a worker needs between jobs, for a wedding or a hospital bill. EPFO tells you about a mismatch only <b className="text-zinc-900">after</b> the claim fails, and fixing it through the employer can take weeks.
          </p>
          <ul className="mt-5 space-y-2.5">
            {[
              "Day and month swapped between Aadhaar and EPFO",
              "An initial written differently, or a bank account in another name",
              "Exit date not marked, or bank KYC not approved",
            ].map((t) => (
              <li key={t} className="flex gap-2.5 text-[15px] text-zinc-700">
                <span className="mt-1 size-4 shrink-0 text-rose-500">
                  <CrossIcon />
                </span>
                {t}
              </li>
            ))}
          </ul>
          <Button onClick={onBegin} className="mt-7 px-6 py-3.5 text-base">
            Check yours in 30 seconds <ArrowRight />
          </Button>
        </Reveal>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- how it works

function SectionTitle({
  eyebrow,
  children,
  sub,
}: {
  eyebrow: string;
  children: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <Reveal className="max-w-3xl">
      <div className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
        {eyebrow}
      </div>
      <h2 className="display mt-3 text-[32px] leading-[1.08] text-zinc-900 md:text-[44px]">
        {children}
      </h2>
      {sub && (
        <p className="mt-4 text-[16px] leading-relaxed text-zinc-600">{sub}</p>
      )}
    </Reveal>
  );
}

function HowItWorks() {
  const steps = [
    {
      n: "1",
      title: "Add four photos",
      text: "Aadhaar, PAN, bank passbook or cheque, and your UAN profile. Gemini Nano reads each one inside Chrome and fills the fields. You can correct anything.",
      badge: <SourceBadge source="on_device" />,
      icon: <SparkIcon />,
      tone: "bg-emerald-500",
    },
    {
      n: "2",
      title: "Plain code compares",
      text: "Fixed rules check name, date of birth, gender, Aadhaar checksum, PAN, IFSC, bank account, exit date and KYC. The AI never decides your claim.",
      badge: <SourceBadge source="code" />,
      icon: <GearIcon />,
      tone: "bg-zinc-800",
    },
    {
      n: "3",
      title: "Fix plan in your language",
      text: "What to fix first, where on the portal, and who approves it. English on device; தமிழ் and हिन्दी from Gemini in the cloud, which sees only issue codes.",
      badge: <SourceBadge source="in_cloud" />,
      icon: <LangIcon />,
      tone: "bg-blue-600",
    },
  ];
  return (
    <section id="how" className="scroll-mt-24 pt-20 md:pt-28">
      <SectionTitle
        eyebrow="How it works"
        sub="One Firebase AI Logic SDK. Each step runs where it belongs, and the app shows you where."
      >
        Three steps. <span className="grad-text">Two places to think.</span>
      </SectionTitle>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {steps.map((s, i) => (
          <Reveal key={s.n} delay={i * 120}>
            <div className="h-full rounded-2xl bg-white p-6 ring-1 ring-zinc-200 transition hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgba(24,24,27,.35)]">
              <div className="flex items-center justify-between">
                <span
                  className={cx(
                    "flex size-10 items-center justify-center rounded-xl p-2 text-white",
                    s.tone,
                  )}
                >
                  {s.icon}
                </span>
                <span className="display text-4xl text-zinc-200">{s.n}</span>
              </div>
              <h3 className="display mt-5 text-xl text-zinc-900">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-zinc-600">
                {s.text}
              </p>
              <div className="mt-4">{s.badge}</div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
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
      step: "Fix plan in Tamil or Hindi",
      where: "cloud",
      mode: "ONLY_IN_CLOUD",
      offline: false,
      data: "Issue codes + our English template. A guard blocks any name, number or date.",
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
      >
        Private where it matters.{" "}
        <span className="grad-text">Cloud where it helps.</span>
      </SectionTitle>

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

// ---------------------------------------------------------------- samples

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
  };
  return (
    <section id="samples" className="scroll-mt-24 pt-20 md:pt-28">
      <SectionTitle
        eyebrow="Try it in 30 seconds"
        sub="Three fictional workers with SPECIMEN documents. Pick one and watch the whole check run."
      >
        Meet three workers. <span className="grad-text">One is ready.</span>
      </SectionTitle>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {PERSONAS.map((p, i) => {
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
      >
        Your laptop reads. <span className="grad-text">Your phone checks.</span>
      </SectionTitle>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <Reveal>
          <DeviceCard
            icon={<LaptopIcon />}
            photo="/photos/helpdesk.jpg"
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
            icon={<PhoneIcon />}
            photo="/photos/phone.jpg"
            alt="A worker's hands holding a phone above a passbook and an ID card (fictional, AI-generated)"
            title="Phone · any browser"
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
        <div className="pointer-events-none absolute inset-0 opacity-40 [background:radial-gradient(600px_300px_at_20%_0%,#059669_0%,transparent_60%),radial-gradient(600px_300px_at_90%_100%,#2563eb_0%,transparent_60%)]" />
        <div className="relative">
          <h2 className="display text-[32px] leading-[1.08] text-white md:text-[48px]">
            Check before you claim.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[16px] leading-relaxed text-zinc-300">
            Thirty seconds now can save weeks of back-and-forth after a
            rejection.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              onClick={onBegin}
              className="w-full px-6 py-3.5 text-base sm:w-auto"
            >
              Start free check <ArrowRight />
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
