import { describe, expect, it } from 'vitest'
import { EXTRACT_PROMPT, buildSummaryPrompt, buildTranslatePrompt, extractSchema, parseFields, pickAadhaar } from './ai'
import { FIX_EN, LANG_NAME } from './fixplan'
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
  it('Aadhaar: the model lists 4-4-4 numbers, code picks the Aadhaar (never the VID)', () => {
    // Real Gemini Nano output for a front+back card that also prints a 16-digit VID (30 Nov 2026).
    const groups = ['7730 0889 2163', '7730 0889 2163', '9186 7890 6417']
    expect(parseFields(JSON.stringify({ name: 'V R', dob: '30/05/1995', gender: 'M', groups }), 'aadhaar').idNumber).toBe('7730 0889 2163')
    expect(parseFields('{"vid":"9186 7890 6417 0314"}', 'aadhaar')).not.toHaveProperty('vid')
  })
})

describe('pickAadhaar', () => {
  it('skips VID, enrolment, PIN and phone lines', () => {
    expect(pickAadhaar(['VID: 9186 7890 6417 0314'])).toBeUndefined()
    expect(pickAadhaar(['Enrolment No: 1234/56789/01234', 'PIN 431203', 'Mobile 9876543210'])).toBeUndefined()
  })
  it('never takes 12 digits out of an unlabelled 16-digit number', () => {
    expect(pickAadhaar(['9186 7890 6417 0314'])).toBeUndefined()
    expect(pickAadhaar(['9186789064170314'])).toBeUndefined()
  })
  it('reads labelled, unspaced, repeated and masked numbers', () => {
    expect(pickAadhaar(['ID NUMBER 4918 3726 5040'])).toBe('4918 3726 5040')
    expect(pickAadhaar(['Aadhaar No. 491837265040'])).toBe('4918 3726 5040')
    expect(pickAadhaar(['XXXX XXXX 5040'])).toBe('XXXX XXXX 5040')
    expect(pickAadhaar(['7730 0889 2163', '7730 0889 2163', 'VID 9186 7890 6417 0314'])).toBe('7730 0889 2163')
  })
  it('uses the direct answer when the copied lines miss the number, but never a slice of the VID', () => {
    const lines = ['DOB: 30/05/1995', 'VID: 9186 7890 6417 0314']
    expect(pickAadhaar(lines, '7730 0889 2163')).toBe('7730 0889 2163')
    expect(pickAadhaar(lines, '9186 7890 6417')).toBeUndefined()
    expect(pickAadhaar(lines, '7890 6417 0314')).toBeUndefined()
    expect(pickAadhaar(lines, '9186 7890 6417 0314')).toBeUndefined()
  })
  it('prefers a number that passes the checksum over a misread one', () => {
    expect(pickAadhaar(['7730 0889 2164', '7730 0889 2163'])).toBe('7730 0889 2163')
  })
})

describe('extraction schema (constrained decoding)', () => {
  const re = (kind: Parameters<typeof extractSchema>[0], key: string) =>
    new RegExp((extractSchema(kind).properties as Record<string, { pattern?: string }>)[key].pattern!)
  it('Aadhaar asks for every 4-4-4 number, which rules out the 16-digit VID', () => {
    expect(Object.keys(extractSchema('aadhaar').properties)).toEqual(['name', 'dob', 'gender', 'groups'])
    const item = (extractSchema('aadhaar').properties as Record<string, { items: { pattern: string } }>).groups.items.pattern
    expect(new RegExp(item).test('7730 0889 2163')).toBe(true)
    expect(new RegExp(item).test('9186 7890 6417 0314')).toBe(false)
  })
  it('names must be in English letters (cards also print Hindi, Marathi or Tamil)', () => {
    expect(re('aadhaar', 'name').test('Vilas Rakhe')).toBe(true)
    expect(re('aadhaar', 'name').test('विलास राखे')).toBe(false)
    expect(re('bank', 'accountHolder').test("R. D'SOUZA")).toBe(true)
  })
  it('PAN, IFSC, last-4 and UAN formats are enforced', () => {
    expect(re('pan', 'idNumber').test('BQXPP4821L')).toBe(true)
    expect(re('pan', 'idNumber').test('BQXP4821L')).toBe(false)
    expect(re('bank', 'ifsc').test('HDFC0002211')).toBe(true)
    expect(re('bank', 'ifsc').test('HDFC000211')).toBe(false)
    expect(re('uan', 'uan').test('100900800700')).toBe(true)
    expect(re('uan', 'bankLast4').test('661')).toBe(false)
  })
})

describe('cloud prompts carry no personal data', () => {
  const all = Object.keys(FIX_EN) as IssueCode[]
  it('summary prompt passes the PII guard', () => {
    expect(() => assertNoPII(buildSummaryPrompt(all, false))).not.toThrow()
  })
  it('translation prompts for all 7 Indian languages pass the PII guard', () => {
    for (const l of ['ta', 'hi', 'te', 'kn', 'ml', 'mr', 'bn'] as const) {
      const p = buildTranslatePrompt(all.map((c) => FIX_EN[c]), l)
      expect(() => assertNoPII(p)).not.toThrow()
      expect(p).toContain(LANG_NAME[l])
    }
  })
  it('summary prompts (ready, warnings only, blocked) pass the PII guard and name the first fix', () => {
    expect(() => assertNoPII(buildSummaryPrompt([], true))).not.toThrow()
    const p = buildSummaryPrompt(['DOB_DAY_MONTH_SWAP'], false)
    expect(p).toContain(FIX_EN.DOB_DAY_MONTH_SWAP.title)
    expect(p).toContain('exactly 2 short sentences')
  })
})

describe('real-document lesson: never trust copied example digits', () => {
  it('drops placeholder-looking last-4 values so the worker types them', () => {
    const f = parseFields(JSON.stringify({ name: 'A B', aadhaarLast4: 'XXXXXXXX1234', bankLast4: '0000', bankIfsc: 'sbin0001234' }), 'uan')
    expect(f.aadhaarLast4).toBeUndefined()
    expect(f.bankLast4).toBeUndefined()
    expect(f.bankIfsc).toBe('SBIN0001234')
  })
  it('keeps real-looking last-4 values', () => {
    expect(parseFields(JSON.stringify({ aadhaarLast4: 'XXXX XXXX 5040' }), 'uan').aadhaarLast4).toBe('5040')
  })
  it('prompts carry no example digits the model could copy', () => {
    for (const p of Object.values(EXTRACT_PROMPT)) expect(p).not.toMatch(/\d{4}/)
  })
})
