import type { DocEntry, DocFields, DocKind } from './types'

/** Fields compared live while the user checks each document. */
export type HintField = 'name' | 'dob' | 'gender'

const NAME_KEYS: Record<DocKind, keyof DocFields> = { aadhaar: 'name', pan: 'name', bank: 'accountHolder', uan: 'name' }

export function normName(v: string | undefined): string {
  return (v ?? '').toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Classic edit distance (small strings only). */
export function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return dp[a.length][b.length]
}

function valueOf(kind: DocKind, field: HintField, f: DocFields | undefined): string | undefined {
  if (!f) return undefined
  if (field === 'name') return f[NAME_KEYS[kind]] as string | undefined
  return f[field] as string | undefined
}

export interface FieldHint {
  /** agree: same as the other documents; differ: not the same */
  state: 'agree' | 'differ'
  /** The value most other documents show, in their own spelling. */
  others?: string
  /** True when the difference is so small (1–2 letters, or 1 date digit) that a misread is likely. */
  likelyMisread?: boolean
}

/** Compare one field of one document with the same field on the other documents. */
export function fieldHint(kind: DocKind, field: HintField, docs: Partial<Record<DocKind, DocEntry>>): FieldHint | null {
  const mine = valueOf(kind, field, docs[kind]?.fields)
  if (!mine) return null
  const norm = (v: string) => (field === 'name' ? normName(v) : v.trim().toUpperCase())
  const others = (Object.keys(docs) as DocKind[])
    .filter((k) => k !== kind)
    .map((k) => valueOf(k, field, docs[k]?.fields))
    .filter((v): v is string => !!v)
  if (others.length === 0) return null
  const counts = new Map<string, { n: number; original: string }>()
  for (const v of others) {
    const key = norm(v)
    const c = counts.get(key)
    counts.set(key, { n: (c?.n ?? 0) + 1, original: c?.original ?? v })
  }
  const [majorityKey, majority] = [...counts.entries()].sort((a, b) => b[1].n - a[1].n)[0]
  if (norm(mine) === majorityKey || counts.has(norm(mine))) return { state: 'agree' }
  const d = editDistance(norm(mine), majorityKey)
  const likelyMisread = field === 'name' ? d >= 1 && d <= 2 && majorityKey.length >= 5 : field === 'dob' ? d === 1 : false
  return { state: 'differ', others: majority.original, likelyMisread }
}
