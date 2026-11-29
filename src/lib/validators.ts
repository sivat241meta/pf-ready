// Deterministic checks. The AI never decides any of these.

const D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
]
const P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
]

export function digitsOnly(s: string | undefined): string {
  return (s ?? '').replace(/\D/g, '')
}

/** Aadhaar: 12 digits, first digit 2-9, Verhoeff checksum. */
export function isValidAadhaar(raw: string | undefined): boolean {
  const s = digitsOnly(raw)
  if (!/^[2-9]\d{11}$/.test(s)) return false
  let c = 0
  const rev = s.split('').reverse().map(Number)
  for (let i = 0; i < rev.length; i++) c = D[c][P[i % 8][rev[i]]]
  return c === 0
}

/** Last 4 digits of an Aadhaar that may be masked (XXXX XXXX 1234). */
export function last4(raw: string | undefined): string | undefined {
  const s = digitsOnly(raw)
  return s.length >= 4 ? s.slice(-4) : undefined
}

export function isMaskedAadhaar(raw: string | undefined): boolean {
  return /[xX*]/.test(raw ?? '') && digitsOnly(raw).length === 4
}

export function normPan(raw: string | undefined): string {
  return (raw ?? '').toUpperCase().replace(/\s/g, '')
}

export function isValidPanFormat(raw: string | undefined): boolean {
  return /^[A-Z]{5}\d{4}[A-Z]$/.test(normPan(raw))
}

/** 4th character P = individual (person). */
export function isIndividualPan(raw: string | undefined): boolean {
  return normPan(raw).charAt(3) === 'P'
}

export function isValidIfsc(raw: string | undefined): boolean {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test((raw ?? '').toUpperCase().replace(/\s/g, ''))
}

const HONORIFICS = new Set(['MR', 'MRS', 'MS', 'MISS', 'SHRI', 'SRI', 'SMT', 'KUMARI', 'KUM', 'DR', 'THIRU', 'TMT'])

/** Upper-case, drop dots/commas/honorifics, collapse spaces. */
export function nameTokens(raw: string | undefined): string[] {
  return (raw ?? '')
    .toUpperCase()
    .replace(/[.,'`’\-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t && !HONORIFICS.has(t))
}

export type NameMatch = 'exact' | 'order_or_initials' | 'different' | 'missing'

/**
 * exact: same tokens in the same order.
 * order_or_initials: same people, written differently — tokens reordered, or an
 *   initial ("R") stands for a full token ("RAGHAVAN"), or spaces differ.
 * different: anything else.
 */
export function compareNames(a: string | undefined, b: string | undefined): NameMatch {
  const A = nameTokens(a)
  const B = nameTokens(b)
  if (!A.length || !B.length) return 'missing'
  if (A.join(' ') === B.join(' ')) return 'exact'
  if (A.join('') === B.join('')) return 'order_or_initials'
  const sortedEq = [...A].sort().join(' ') === [...B].sort().join(' ')
  if (sortedEq) return 'order_or_initials'
  // Initials: every token on the shorter side matches a token on the other side,
  // either fully or as its first letter, and full tokens are not reused.
  const [short, long] = A.length <= B.length ? [A, B] : [B, A]
  const pool = [...long]
  let fullMatches = 0
  for (const t of short) {
    const exact = pool.indexOf(t)
    if (exact >= 0) {
      pool.splice(exact, 1)
      fullMatches++
      continue
    }
    if (t.length === 1) {
      const idx = pool.findIndex((p) => p.startsWith(t))
      if (idx >= 0) {
        pool.splice(idx, 1)
        continue
      }
    }
    // long side may hold the initial
    const idx = pool.findIndex((p) => p.length === 1 && t.startsWith(p))
    if (idx >= 0) {
      pool.splice(idx, 1)
      continue
    }
    return 'different'
  }
  // every leftover token must be an initial (single letter) — otherwise a word is missing
  if (pool.some((p) => p.length > 1)) return 'different'
  return fullMatches >= 1 ? 'order_or_initials' : 'different'
}

export type DobMatch = 'exact' | 'day_month_swap' | 'different' | 'missing'

export function compareDob(a: string | undefined, b: string | undefined): DobMatch {
  if (!a || !b) return 'missing'
  if (a === b) return 'exact'
  const [ya, ma, da] = a.split('-')
  const [yb, mb, db] = b.split('-')
  if (ya === yb && ma === db && da === mb) return 'day_month_swap'
  return 'different'
}

/** Accepts DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY or YYYY-MM-DD; returns ISO or undefined. */
export function toIsoDate(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  const s = raw.trim()
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (m) return validIso(m[1], m[2], m[3])
  m = s.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/)
  if (m) return validIso(m[3], m[2].padStart(2, '0'), m[1].padStart(2, '0'))
  return undefined
}

function validIso(y: string, m: string, d: string): string | undefined {
  const dt = new Date(`${y}-${m}-${d}T00:00:00Z`)
  if (Number.isNaN(dt.getTime())) return undefined
  if (dt.getUTCMonth() + 1 !== Number(m) || dt.getUTCDate() !== Number(d)) return undefined
  return `${y}-${m}-${d}`
}

export function formatDob(iso: string | undefined): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  return `${d}-${m}-${y}`
}
