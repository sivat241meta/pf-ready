import { describe, expect, it } from 'vitest'
import { buildLetterPrompt, fillLetter, letterValues, partsToText, PLACEHOLDERS, tidyLetter } from './letter'
import { assertNoPII } from './pii'
import { PERSONAS } from './samples'
import type { DocEntry, DocKind } from './types'

const arun = PERSONAS.find((p) => p.id === 'B')!
const docs = Object.fromEntries(Object.entries(arun.fields).map(([k, f]) => [k, { kind: k, fields: f, source: 'on_device', ms: 0 } as DocEntry])) as Record<DocKind, DocEntry>

describe('request letter: cloud writes, device fills', () => {
  it('the cloud prompt carries no personal data and lists every placeholder', () => {
    const p = buildLetterPrompt(['DOB_DAY_MONTH_SWAP', 'BANK_KYC_NOT_APPROVED'])
    expect(() => assertNoPII(p)).not.toThrow()
    for (const ph of PLACEHOLDERS) expect(p).toContain(`{{${ph}}}`)
    expect(p).not.toContain('Arun')
  })
  it('fills placeholders on device with the worker\'s own values', () => {
    const values = letterValues(docs, new Date('2026-11-30'))
    const parts = fillLetter('Dear HR team,\nMy UAN {{UAN}} shows {{DOB_EPFO}} but Aadhaar shows {{DOB_AADHAAR}}.\nRegards,\n{{FULL_NAME}}', values)
    const text = partsToText(parts)
    expect(text).toContain('100900800700')
    expect(text).toContain('03-12-1990')
    expect(text).toContain('12-03-1990')
    expect(text).toContain('Arun Prakash')
    expect(parts.filter((x) => 'key' in x && x.known)).toHaveLength(4)
  })
  it('an unknown or missing placeholder becomes a visible blank, never invented', () => {
    const parts = fillLetter('Employer code {{EMPLOYER_CODE}}', {})
    expect(partsToText(parts)).toBe('Employer code [employer code]')
    expect(parts.some((x) => 'key' in x && !x.known)).toBe(true)
  })
  it('puts the greeting and sign-off on their own lines', () => {
    expect(tidyLetter('Dear HR team, Please help. Regards, {{FULL_NAME}} UAN: {{UAN}}')).toBe('Dear HR team,\n\nPlease help.\n\nRegards,\n{{FULL_NAME}}\nUAN: {{UAN}}')
  })
})
