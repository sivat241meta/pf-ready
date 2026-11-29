import type { DocEntry, DocKind } from './types'
import { nameTokens } from './validators'

export type PIIKind = 'aadhaar' | 'pan' | 'phone' | 'date' | 'email' | 'account' | 'ifsc' | 'name'

const PATTERNS: [PIIKind, RegExp][] = [
  ['aadhaar', /\b\d{4}\s?\d{4}\s?\d{4}\b/],
  ['pan', /\b[A-Z]{5}\d{4}[A-Z]\b/i],
  ['phone', /(?:\+91[\s-]?)?\b[6-9]\d{4}\s?\d{5}\b/],
  ['date', /\b\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b/],
  ['email', /[\w.+-]+@[\w-]+\.[\w.]+/],
  ['account', /\b\d{9,18}\b/],
  ['ifsc', /\b[A-Z]{4}0[A-Z0-9]{6}\b/i],
]

/** Words from the user's own names that must never reach the cloud. */
export function nameWords(docs: Partial<Record<DocKind, DocEntry>>): string[] {
  const words = new Set<string>()
  for (const d of Object.values(docs)) {
    for (const n of [d?.fields.name, d?.fields.fatherName, d?.fields.accountHolder]) {
      for (const t of nameTokens(n)) if (t.length >= 3) words.add(t)
    }
  }
  return [...words]
}

export function findPII(text: string, names: string[] = []): PIIKind[] {
  const hits = new Set<PIIKind>()
  for (const [k, re] of PATTERNS) if (re.test(text)) hits.add(k)
  const upper = text.toUpperCase()
  for (const w of names) if (new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(upper)) hits.add('name')
  return [...hits]
}

export class PIIBlockedError extends Error {
  kinds: PIIKind[]
  constructor(kinds: PIIKind[]) {
    super(`Blocked: cloud request contained personal data (${kinds.join(', ')})`)
    this.kinds = kinds
  }
}

/** Throws before anything personal can leave the device. */
export function assertNoPII(text: string, names: string[] = []): void {
  const k = findPII(text, names)
  if (k.length) throw new PIIBlockedError(k)
}
