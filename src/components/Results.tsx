import type { CheckResult, DocKind, GridRow, Source } from '../lib/types'
import { Card, SourceBadge, StatusPill, cx } from './ui'

const ROWS: { key: GridRow; label: string }[] = [
  { key: 'name', label: 'Name' },
  { key: 'dob', label: 'Date of birth' },
  { key: 'gender', label: 'Gender' },
  { key: 'aadhaar', label: 'Aadhaar number' },
  { key: 'pan', label: 'PAN' },
  { key: 'bank', label: 'Bank account' },
  { key: 'exit', label: 'Date of exit' },
]
const COLS: { key: DocKind; label: string }[] = [
  { key: 'aadhaar', label: 'Aadhaar' },
  { key: 'pan', label: 'PAN' },
  { key: 'bank', label: 'Bank' },
  { key: 'uan', label: 'EPFO (UAN)' },
]

export function ScoreRing({ score, ready }: { score: number; ready: boolean }) {
  const r = 52
  const c = 2 * Math.PI * r
  const color = ready ? (score === 100 ? '#059669' : '#d97706') : '#e11d48'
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

export function Verdict({ result, summary, summarySource }: { result: CheckResult; summary: string; summarySource: Source }) {
  const blocks = result.findings.filter((f) => f.severity === 'block').length
  const warns = result.findings.filter((f) => f.severity === 'warn').length
  return (
    <Card className="rise relative overflow-hidden p-6 md:p-8">
      <div
        className={cx(
          'pointer-events-none absolute inset-x-0 top-0 h-1',
          result.ready ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-500' : 'bg-gradient-to-r from-rose-500 to-orange-400',
        )}
      />
      <div className="flex flex-col items-center gap-6 md:flex-row md:items-center">
        <ScoreRing score={result.score} ready={result.ready} />
        <div className="flex-1 text-center md:text-left">
          <div
            className={cx(
              'inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide',
              result.ready ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700',
            )}
          >
            {result.ready ? 'Ready to claim' : 'Not ready yet'}
          </div>
          <h2 className="display mt-3 text-[26px] leading-tight text-zinc-900 md:text-[34px]">
            {result.ready
              ? warns
                ? `No blockers. ${warns} thing${warns > 1 ? 's' : ''} worth checking.`
                : 'Your documents agree. File with confidence.'
              : `${blocks} issue${blocks > 1 ? 's' : ''} would get this claim returned.`}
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
    </Card>
  )
}

export function MatchGrid({ result }: { result: CheckResult }) {
  const rowFinding = (row: GridRow) => result.findings.filter((f) => f.row === row)
  return (
    <Card className="rise overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 md:px-6">
        <div>
          <h3 className="display text-lg text-zinc-900">Match grid</h3>
          <p className="text-xs text-zinc-500">Every cell is decided by a fixed rule in code, not by AI.</p>
        </div>
        <div className="hidden items-center gap-2 sm:flex">
          <StatusPill status="ok" />
          <StatusPill status="warn" />
          <StatusPill status="block" />
        </div>
      </div>
      {/* Phones: one card per field */}
      <ul className="divide-y divide-zinc-100 md:hidden">
        {ROWS.map((r) => {
          const fs = rowFinding(r.key)
          const worst = fs.some((f) => f.severity === 'block') ? 'block' : fs.length ? 'warn' : null
          const cells = COLS.map((c) => ({ c, cell: result.grid[r.key][c.key] })).filter((x) => x.cell)
          if (!cells.length && !fs.length) return null
          return (
            <li key={r.key} className={cx('px-5 py-4', worst === 'block' && 'bg-rose-50/50', worst === 'warn' && 'bg-amber-50/40')}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-zinc-900">{r.label}</span>
                <StatusPill status={worst ?? 'ok'} />
              </div>
              {fs.map((f) => (
                <div key={f.code} className={cx('mt-1 text-xs', f.severity === 'block' ? 'text-rose-700' : 'text-amber-700')}>
                  {f.rule}
                </div>
              ))}
              <dl className="mt-3 grid grid-cols-2 gap-2">
                {cells.map(({ c, cell }) => (
                  <div key={c.key} className="min-w-0 rounded-lg bg-white px-3 py-2 ring-1 ring-zinc-200">
                    <dt className={cx('text-[10px] font-semibold uppercase tracking-wide', c.key === 'uan' ? 'text-emerald-700' : 'text-zinc-400')}>{c.label}</dt>
                    <dd className="mt-0.5 flex items-center justify-between gap-1">
                      <span className="truncate font-mono text-[13px] text-zinc-800">{cell!.value || '—'}</span>
                      <span className={cx('size-2 shrink-0 rounded-full', cell!.status === 'ok' ? 'bg-emerald-500' : cell!.status === 'block' ? 'bg-rose-500' : cell!.status === 'warn' ? 'bg-amber-500' : 'bg-zinc-300')} />
                    </dd>
                  </div>
                ))}
              </dl>
            </li>
          )
        })}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="bg-zinc-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <th className="px-6 py-3">Field</th>
              {COLS.map((c) => (
                <th key={c.key} className={cx('px-4 py-3', c.key === 'uan' && 'text-emerald-700')}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => {
              const fs = rowFinding(r.key)
              const worst = fs.some((f) => f.severity === 'block') ? 'block' : fs.length ? 'warn' : null
              return (
                <tr key={r.key} className={cx('border-t border-zinc-100 align-top', worst === 'block' && 'bg-rose-50/40', worst === 'warn' && 'bg-amber-50/30')}>
                  <td className="px-6 py-3.5">
                    <div className="font-semibold text-zinc-800">{r.label}</div>
                    {fs.map((f) => (
                      <div key={f.code} className={cx('mt-1 text-xs', f.severity === 'block' ? 'text-rose-700' : 'text-amber-700')}>
                        {f.rule}
                      </div>
                    ))}
                  </td>
                  {COLS.map((c) => {
                    const cell = result.grid[r.key][c.key]
                    return (
                      <td key={c.key} className="px-4 py-3.5">
                        {cell ? (
                          <div className="space-y-1">
                            {cell.value && <div className="font-mono text-[13px] text-zinc-800">{cell.value}</div>}
                            <StatusPill status={cell.status} />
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
          </tbody>
        </table>
      </div>
    </Card>
  )
}
