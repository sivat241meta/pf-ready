import { describe, expect, it } from 'vitest'
import { assertNoPII, findPII, nameWords, PIIBlockedError } from './pii'
import type { DocEntry } from './types'

describe('PII guard', () => {
  it('lets issue codes and generic text through', () => {
    expect(findPII('{"lang":"ta","issues":["DOB_DAY_MONTH_SWAP","EXIT_DATE_MISSING"]}')).toEqual([])
  })
  it('blocks Aadhaar, PAN, phone, dates, email, account and IFSC', () => {
    expect(findPII('aadhaar 2345 6789 0124')).toContain('aadhaar')
    expect(findPII('pan ABCPR1234K')).toContain('pan')
    expect(findPII('call 98400 12345')).toContain('phone')
    expect(findPII('born 03/12/1990')).toContain('date')
    expect(findPII('a@b.com')).toContain('email')
    expect(findPII('acct 001234567890')).toContain('account')
    expect(findPII('SBIN0001234')).toContain('ifsc')
  })
  it('blocks the user’s own name words', () => {
    const docs = { aadhaar: { kind: 'aadhaar', source: 'manual', ms: 0, fields: { name: 'Meena Raghavan' } } as DocEntry }
    const names = nameWords(docs)
    expect(findPII('Explain for Meena please', names)).toContain('name')
    expect(() => assertNoPII('Dear RAGHAVAN', names)).toThrow(PIIBlockedError)
  })
})
