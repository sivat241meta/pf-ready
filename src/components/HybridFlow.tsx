import type { ReactNode } from 'react'
import { CloudIcon, GearIcon, IdIcon, LangIcon, LockIcon, SparkIcon, cx } from './ui'

/** Animated picture of the hybrid design: everything personal stays left of the privacy line. */
export function HybridFlow() {
  return (
    <div className="relative overflow-hidden rounded-2xl ring-1 ring-zinc-200">
      <div className="grid md:grid-cols-[minmax(0,1.9fr)_auto_minmax(0,1fr)]">
        {/* device side */}
        <div className="bg-gradient-to-br from-emerald-50 to-white p-5 md:p-6">
          <Zone icon={<LockIcon />} tone="text-emerald-700" title="Your device" note="Photos and fields never leave" />
          <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:gap-0">
            <Node icon={<IdIcon />} tone="bg-emerald-500" title="4 photos" sub="Aadhaar, PAN, bank, UAN" />
            <Wire />
            <Node icon={<SparkIcon />} tone="bg-emerald-600" title="Gemini Nano" sub="reads fields · 2 s" />
            <Wire />
            <Node icon={<GearIcon />} tone="bg-zinc-800" title="Rules in code" sub="match grid + score" />
            <Wire />
            <Node icon={<span className="font-mono text-[9px] font-bold">{'{ }'}</span>} tone="bg-teal-600" title="Issue code" sub="no name, number, date" />
          </div>
        </div>

        {/* privacy line */}
        <div className="relative flex items-center justify-center bg-white px-3 py-2 md:px-0 md:py-0">
          <div className="absolute inset-x-6 top-1/2 h-0 border-t-2 border-dashed border-rose-300 md:inset-x-auto md:inset-y-5 md:left-1/2 md:top-auto md:h-auto md:w-0 md:border-l-2 md:border-t-0" />
          <span className="relative rounded-full bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-rose-600 ring-1 ring-rose-200 md:[writing-mode:vertical-rl] md:rotate-180 md:px-1 md:py-2">Privacy line</span>
        </div>

        {/* cloud side */}
        <div className="bg-gradient-to-br from-white to-blue-50 p-5 md:p-6">
          <Zone icon={<CloudIcon />} tone="text-blue-700" title="Cloud" note="Only when you pick an Indian language" />
          <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:gap-0">
            <Node icon={<CloudIcon />} tone="bg-blue-600" title="Gemini" sub="App Check protected" />
            <Wire tone="blue" />
            <Node icon={<LangIcon />} tone="bg-indigo-600" title="Fix plan" sub="7 Indian languages" />
          </div>
        </div>
      </div>

      {/* the only thing that crosses */}
      <div className="relative hidden h-11 border-t border-zinc-100 bg-white md:block">
        <span className="absolute left-6 top-1/2 -translate-y-1/2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">The only thing that crosses:</span>
        <span className="packet absolute top-1/2 -translate-y-1/2 rounded-md bg-zinc-900 px-2.5 py-1 font-mono text-[11px] text-emerald-300 shadow-lg">{'{"issues":["DOB_DAY_MONTH_SWAP"]}'}</span>
      </div>
      <div className="border-t border-zinc-100 bg-white px-5 py-3 md:hidden">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">The only thing that crosses</div>
        <code className="mt-1 inline-block rounded-md bg-zinc-900 px-2.5 py-1 font-mono text-[11px] text-emerald-300">{'{"issues":["DOB_DAY_MONTH_SWAP"]}'}</code>
      </div>
    </div>
  )
}

function Zone({ icon, tone, title, note }: { icon: ReactNode; tone: string; title: string; note: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cx('size-4', tone)}>{icon}</span>
      <span className={cx('text-xs font-bold uppercase tracking-wider', tone)}>{title}</span>
      <span className="text-xs text-zinc-500">· {note}</span>
    </div>
  )
}

function Node({ icon, tone, title, sub }: { icon: ReactNode; tone: string; title: string; sub: string }) {
  return (
    <div className="flex shrink-0 items-center gap-2.5 rounded-xl bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(24,24,27,.06)] ring-1 ring-zinc-200 md:flex-col md:items-start md:gap-2 md:px-3 md:py-3">
      <span className={cx('flex size-8 items-center justify-center rounded-lg p-1.5 text-white', tone)}>{icon}</span>
      <span>
        <span className="block text-[13px] font-bold leading-tight text-zinc-900">{title}</span>
        <span className="block text-[11px] leading-tight text-zinc-500">{sub}</span>
      </span>
    </div>
  )
}

function Wire({ tone = 'emerald' }: { tone?: 'emerald' | 'blue' }) {
  return (
    <div className="hidden min-w-4 flex-1 items-center md:flex" aria-hidden>
      <div className={cx('wire h-0.5 flex-1 rounded-full', tone === 'emerald' ? 'wire-emerald' : 'wire-blue')} />
      <svg viewBox="0 0 8 8" className={cx('-ml-0.5 size-2', tone === 'emerald' ? 'fill-emerald-500' : 'fill-blue-500')}>
        <path d="M0 0l8 4-8 4z" />
      </svg>
    </div>
  )
}
