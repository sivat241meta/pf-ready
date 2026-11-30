import { describe, expect, it } from 'vitest'
import { editDistance, fieldHint } from './hints'
import { PERSONAS } from './samples'
import type { DocEntry, DocKind } from './types'

const docsOf = (id: string, patch?: (d: Record<DocKind, DocEntry>) => void) => {
  const p = PERSONAS.find((x) => x.id === id)!
  const d = Object.fromEntries(Object.entries(p.fields).map(([k, f]) => [k, { kind: k, fields: { ...f }, source: 'on_device', ms: 0 } as DocEntry])) as Record<DocKind, DocEntry>
  patch?.(d)
  return d
}

describe('live cross-document hints', () => {
  it('edit distance', () => {
    expect(editDistance('MEENA', 'REENA')).toBe(1)
    expect(editDistance('DIVYA', 'DIVYNA')).toBe(1)
  })
  it('a one-letter name misread is flagged with the other documents\' spelling', () => {
    const d = docsOf('A', (x) => (x.aadhaar.fields.name = 'Reena Raghavan'))
    expect(fieldHint('aadhaar', 'name', d)).toEqual({ state: 'differ', others: 'MEENA RAGHAVAN', likelyMisread: true })
  })
  it('a one-digit date misread is flagged; a real day/month swap is not called a misread', () => {
    const d = docsOf('E', (x) => (x.aadhaar.fields.dob = '1985-06-06'))
    expect(fieldHint('aadhaar', 'dob', d)?.likelyMisread).toBe(true)
    const arun = docsOf('B')
    expect(fieldHint('uan', 'dob', arun)).toMatchObject({ state: 'differ', likelyMisread: false })
  })
  it('real name differences (initials) are not called misreads', () => {
    const k = docsOf('C')
    expect(fieldHint('uan', 'name', k)).toMatchObject({ state: 'differ', likelyMisread: false })
  })
  it('matching fields agree', () => {
    expect(fieldHint('pan', 'name', docsOf('A'))).toEqual({ state: 'agree' })
  })
})
