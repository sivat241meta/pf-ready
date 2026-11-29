import { describe, expect, it } from 'vitest'
import { buildSummaryPrompt, buildTranslatePrompt, parseFields } from './ai'
import { FIX_EN } from './fixplan'
import { assertNoPII } from './pii'
import type { IssueCode } from './types'

describe('parseFields', () => {
  it('cleans model JSON: fences, dates, gender, unknown keys, last-4 digits', () => {
    const raw = '```json\n{"name":"Meena Raghavan","dob":"14/07/1988","gender":"Female","idNumber":"2345 6789 0124","hack":"x","ifsc":""}\n```'
    expect(parseFields(raw, 'aadhaar')).toEqual({ name: 'Meena Raghavan', dob: '1988-07-14', gender: 'F', idNumber: '2345 6789 0124' })
    expect(parseFields('{"accountHolder":"Meena R","ifsc":"sbin 0001234","accountLast4":"00123454321"}', 'bank')).toEqual({
      accountHolder: 'Meena R',
      ifsc: 'SBIN0001234',
      accountLast4: '4321',
    })
  })
  it('returns {} for broken JSON instead of throwing', () => {
    expect(parseFields('not json', 'pan')).toEqual({})
  })
})

describe('cloud prompts carry no personal data', () => {
  const all = Object.keys(FIX_EN) as IssueCode[]
  it('summary prompt passes the PII guard', () => {
    expect(() => assertNoPII(buildSummaryPrompt(all, false))).not.toThrow()
  })
  it('translation prompts pass the PII guard', () => {
    expect(() => assertNoPII(buildTranslatePrompt(all.map((c) => FIX_EN[c]), 'ta'))).not.toThrow()
    expect(() => assertNoPII(buildTranslatePrompt(all.map((c) => FIX_EN[c]), 'hi'))).not.toThrow()
  })
})
