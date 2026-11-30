import { useState, type ReactNode } from 'react'
import { PLAIN } from '../lib/explain'
import type { CellResult, CheckResult, DocKind, GridRow, Source } from '../lib/types'
import { issueIcon, ROW_ICON } from './rowIcon'
import { BadCircleIcon, BankIcon, Card, CardIcon, IdIcon, OkCircleIcon, SourceBadge, UserIcon, WarnCircleIcon, cx } from './ui'

const ROWS: { key: GridRow; label: string }[] = [
  { key: 'name', label: 'Name' },
  { key: 'dob', label: 'Date of birth' },
  { key: 'gender', label: 'Gender' },
  { key: 'aadhaar', label: 'Aadhaar number' },
  { key: 'pan', label: 'PAN' },
  { key: 'bank', label: 'Bank account' },
  { key: 'exit', label: 'Date of exit' },
]
const COLS: { key: DocKind; label: string; short: string; icon: ReactNode }[] = [
  { key: 'aadhaar', label: 'Aadhaar', short: 'Aadhaar', icon: <IdIcon /> },
  { key: 'pan', label: 'PAN', short: 'PAN', icon: <CardIcon /> },
  { key: 'bank', label: 'Bank', short: 'Bank', icon: <BankIcon /> },
  { key: 'uan', label: 'EPFO (UAN)', short: 'EPFO', icon: <UserIcon /> },
]

export function ScoreRing({ score, ready }: { score: number; ready: boolean }) {
  const r = 52
  const c = 2 * Math.PI * r
  const color = ready ? (score === 100 ? '#138808' : '#e57c10') : '#e11d48'
  return (
    <div className="relative size-32 shrink-0 md:size-36">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#f1f1f4" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          style={{ transition: 'stroke-dashoffset 1s ease-out' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="display text-4xl text-zinc-900">{score}</span>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">readiness</span>
      </div>
    </div>
  )
}

const SEV_TONE = {
  block: { tile: 'bg-rose-500 text-white', row: 'bg-rose-50/60', text: 'text-rose-700', ring: 'ring-rose-200' },
  warn: { tile: 'bg-amber-500 text-white', row: 'bg-amber-50/60', text: 'text-amber-800', ring: 'ring-amber-200' },
} as const

function StatusIcon({ status, className }: { status: CellResult['status']; className?: string }) {
  if (status === 'ok') return <span className={cx('size-4 shrink-0 text-emerald-600', className)} aria-label="match"><OkCircleIcon /></span>
  if (status === 'block') return <span className={cx('size-4 shrink-0 text-rose-600', className)} aria-label="will be rejected"><BadCircleIcon /></span>
  if (status === 'warn') return <span className={cx('size-4 shrink-0 text-amber-600', className)} aria-label="check"><WarnCircleIcon /></span>
  return null
}

/** Highlight the letters that differ from the reference value (same length, case-insensitive). */
function Diff({ value, against }: { value: string; against?: string }) {
  if (!against || value.length !== against.length || value.toUpperCase() === against.toUpperCase()) return <>{value}</>
  return (
    <>
      {value.split('').map((ch, i) =>
        ch.toUpperCase() === against[i].toUpperCase() ? (
          <span key={i}>{ch}</span>
        ) : (
          <mark key={i} className="rounded-sm bg-rose-200/80 px-px text-rose-900">
            {ch}
          </mark>
        ),
      )}
    </>
  )
}

export function Verdict({ result, summary, summarySource }: { result: CheckResult; summary: string; summarySource: Source }) {
  const blocks = result.findings.filter((f) => f.severity === 'block').length
  const warns = result.findings.filter((f) => f.severity === 'warn').length
  const ordered = [...result.findings].sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'block' ? -1 : 1))
  return (
    <Card className="rise relative overflow-hidden">
      <div
        className={cx(
          'pointer-events-none absolute inset-x-0 top-0 h-1',
          result.ready ? 'bg-gradient-to-r from-saffron via-emerald-500 to-blue-600' : 'bg-gradient-to-r from-rose-500 to-orange-400',
        )}
      />
      <div className="flex flex-col items-center gap-6 p-6 md:flex-row md:items-center md:p-8">
        <ScoreRing score={result.score} ready={result.ready} />
        <div className="flex-1 text-center md:text-left">
          <div
            className={cx(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-wide',
              result.ready ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700',
            )}
          >
            <span className="size-3.5">{result.ready ? <OkCircleIcon /> : <BadCircleIcon />}</span>
            {result.ready ? 'Ready to claim' : 'Not ready yet'}
          </div>
          <h2 className="display mt-3 text-[26px] leading-tight text-zinc-900 md:text-[34px]">
            {result.ready
              ? warns
                ? `No blockers. ${warns} thing${warns > 1 ? 's' : ''} worth checking.`
                : 'Your documents agree. File with confidence.'
              : `${blocks} problem${blocks > 1 ? 's' : ''} would get this claim returned.`}
          </h2>
          {summary ? (
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-zinc-600">{summary}</p>
          ) : (
            <div className="mt-3 space-y-2" aria-label="Writing a summary">
              <div className="h-3 w-11/12 animate-pulse rounded bg-zinc-100" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-zinc-100" />
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 md:justify-start">
            <SourceBadge source="code" />
            {summarySource !== 'code' && <SourceBadge source={summarySource} />}
          </div>
        </div>
      </div>

      {/* Why, in plain words, with the values side by side */}
      <div className="border-t border-zinc-100 bg-zinc-50/50 px-5 py-5 md:px-8">
        <div className="text-xs font-bold uppercase tracking-wider text-zinc-500">{ordered.length ? 'Why' : 'What we checked'}</div>
        {ordered.length === 0 ? (
          <div className="mt-3 flex items-center gap-3 rounded-xl bg-white p-3.5 ring-1 ring-emerald-200">
            <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-500 p-2 text-white">
              <OkCircleIcon />
            </span>
            <span className="text-[14px] font-semibold text-zinc-800">Name, date of birth, gender, Aadhaar, PAN, bank account and exit date all agree.</span>
          </div>
        ) : (
          <ul className="mt-3 grid gap-2.5">
            {ordered.map((f) => {
              const tone = SEV_TONE[f.severity]
              const cells = COLS.map((c) => ({ c, cell: result.grid[f.row]?.[c.key] })).filter((x) => x.cell?.value)
              return (
                <li key={f.code} className={cx('flex gap-3 rounded-xl bg-white p-3.5 ring-1', tone.ring)}>
                  <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-lg p-2', tone.tile)}>{issueIcon(f.code, f.row)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-bold text-zinc-900">{PLAIN[f.code]}</span>
                      <span className={cx('rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide', f.severity === 'block' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800')}>
                        {f.severity === 'block' ? 'Blocks claim' : 'Check'}
                      </span>
                    </div>
                    {cells.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {cells.map(({ c, cell }) => (
                          <span
                            key={c.key}
                            className={cx(
                              'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] ring-1 ring-inset',
                              cell!.status === 'block' ? 'bg-rose-50 ring-rose-200' : cell!.status === 'warn' ? 'bg-amber-50 ring-amber-200' : 'bg-white ring-zinc-200',
                            )}
                          >
                            <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">{c.short}</span>
                            <span className="font-mono text-zinc-900">
                              <Diff value={cell!.value!} against={c.key === 'aadhaar' ? undefined : result.grid[f.row]?.aadhaar?.value} />
                            </span>
                            <StatusIcon status={cell!.status} className="size-3.5" />
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Card>
  )
}

export function MatchGrid({ result }: { result: CheckResult }) {
  const [onlyProblems, setOnlyProblems] = useState(false)
  const rowFinding = (row: GridRow) => result.findings.filter((f) => f.row === row)
  const worstOf = (row: GridRow) => {
    const fs = rowFinding(row)
    return fs.some((f) => f.severity === 'block') ? 'block' : fs.length ? 'warn' : null
  }
  const rows = ROWS.filter((r) => COLS.some((c) => result.grid[r.key][c.key]) || rowFinding(r.key).length).filter((r) => !onlyProblems || worstOf(r.key))
  return (
    <Card className="rise overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4 md:px-6">
        <div>
          <h3 className="display text-lg text-zinc-900">Match grid</h3>
          <p className="text-xs text-zinc-500">Every cell is decided by a fixed rule in code, not by AI. Aadhaar is the reference.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="hidden items-center gap-3 text-[11px] font-semibold text-zinc-600 sm:flex">
            <span className="inline-flex items-center gap-1"><StatusIcon status="ok" /> Match</span>
            <span className="inline-flex items-center gap-1"><StatusIcon status="warn" /> Check</span>
            <span className="inline-flex items-center gap-1"><StatusIcon status="block" /> Will be rejected</span>
          </div>
          <div className="no-print grid grid-cols-2 rounded-lg bg-zinc-100 p-0.5 text-[12px] font-semibold">
            <button onClick={() => setOnlyProblems(false)} className={cx('rounded-md px-2.5 py-1 transition', !onlyProblems ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500')}>All fields</button>
            <button onClick={() => setOnlyProblems(true)} className={cx('rounded-md px-2.5 py-1 transition', onlyProblems ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500')}>Problems only</button>
          </div>
        </div>
      </div>

      {/* Phones: one card per field */}
      <ul className="divide-y divide-zinc-100 md:hidden">
        {rows.map((r) => {
          const fs = rowFinding(r.key)
          const worst = worstOf(r.key)
          const cells = COLS.map((c) => ({ c, cell: result.grid[r.key][c.key] })).filter((x) => x.cell)
          return (
            <li key={r.key} className={cx('px-5 py-4', worst === 'block' && 'bg-rose-50/50', worst === 'warn' && 'bg-amber-50/40')}>
              <div className="flex items-center gap-2.5">
                <span className={cx('flex size-8 items-center justify-center rounded-lg p-1.5', worst === 'block' ? 'bg-rose-500 text-white' : worst === 'warn' ? 'bg-amber-500 text-white' : 'bg-emerald-50 text-emerald-700')}>{ROW_ICON[r.key]}</span>
                <span className="flex-1 font-semibold text-zinc-900">{r.label}</span>
                <StatusIcon status={worst ?? 'ok'} className="size-5" />
              </div>
              {fs.map((f) => (
                <div key={f.code} className={cx('mt-1.5 text-xs font-medium', f.severity === 'block' ? 'text-rose-700' : 'text-amber-700')}>
                  {PLAIN[f.code]}
                </div>
              ))}
              <dl className="mt-3 grid grid-cols-2 gap-2">
                {cells.map(({ c, cell }) => (
                  <div key={c.key} className={cx('min-w-0 rounded-lg px-3 py-2 ring-1', cell!.status === 'block' ? 'bg-white ring-rose-300' : cell!.status === 'warn' ? 'bg-white ring-amber-300' : 'bg-white ring-zinc-200')}>
                    <dt className={cx('text-[10px] font-semibold uppercase tracking-wide', c.key === 'uan' ? 'text-emerald-700' : 'text-zinc-400')}>{c.label}</dt>
                    <dd className="mt-0.5 flex items-start justify-between gap-1">
                      <span className="min-w-0 break-all font-mono text-[13px] text-zinc-800">
                        <Diff value={cell!.value || '—'} against={c.key === 'aadhaar' ? undefined : result.grid[r.key].aadhaar?.value} />
                      </span>
                      <StatusIcon status={cell!.status} />
                    </dd>
                  </div>
                ))}
              </dl>
            </li>
          )
        })}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="bg-zinc-50/80 text-left text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              <th className="px-6 py-3">Field</th>
              {COLS.map((c) => (
                <th key={c.key} className={cx('px-4 py-3', c.key === 'uan' && 'bg-emerald-50/70 text-emerald-700')}>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-3.5">{c.icon}</span>
                    {c.label}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const fs = rowFinding(r.key)
              const worst = worstOf(r.key)
              return (
                <tr key={r.key} className={cx('border-t border-zinc-100 align-top transition-colors', worst === 'block' && 'bg-rose-50/40', worst === 'warn' && 'bg-amber-50/30')}>
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className={cx('flex size-8 shrink-0 items-center justify-center rounded-lg p-1.5', worst === 'block' ? 'bg-rose-500 text-white' : worst === 'warn' ? 'bg-amber-500 text-white' : 'bg-emerald-50 text-emerald-700')}>{ROW_ICON[r.key]}</span>
                      <span className="font-semibold text-zinc-800">{r.label}</span>
                    </div>
                    {fs.map((f) => (
                      <div key={f.code} className={cx('mt-1.5 max-w-[240px] text-xs font-medium leading-snug', f.severity === 'block' ? 'text-rose-700' : 'text-amber-700')}>
                        {PLAIN[f.code]}
                      </div>
                    ))}
                  </td>
                  {COLS.map((c) => {
                    const cell = result.grid[r.key][c.key]
                    return (
                      <td key={c.key} className={cx('px-4 py-3.5', c.key === 'uan' && 'bg-emerald-50/30')}>
                        {cell ? (
                          <div className={cx('inline-flex max-w-full items-center gap-2 rounded-md px-2 py-1', cell.status === 'block' ? 'bg-rose-100/70 ring-1 ring-rose-200' : cell.status === 'warn' ? 'bg-amber-100/60 ring-1 ring-amber-200' : '')}>
                            {cell.value ? (
                              <span className="truncate font-mono text-[13px] text-zinc-800">
                                <Diff value={cell.value} against={c.key === 'aadhaar' ? undefined : result.grid[r.key].aadhaar?.value} />
                              </span>
                            ) : (
                              <span className="text-[12px] text-zinc-500">{cell.status === 'ok' ? 'Marked' : '—'}</span>
                            )}
                            <StatusIcon status={cell.status} />
                          </div>
                        ) : (
                          <span className="text-zinc-300">—</span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-6 text-center text-sm font-semibold text-emerald-700">No problems: every field agrees.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
