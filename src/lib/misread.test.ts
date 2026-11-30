import { expect, it } from 'vitest'
import { evaluate } from './rules'
import { PERSONAS } from './samples'
it('the misreads seen in the accuracy test are flagged, never passed (docs/results.md)', () => {
  const base = (id: number) => Object.fromEntries(Object.entries(PERSONAS[id].fields).map(([k, f]) => [k, { kind: k, fields: { ...f }, source: 'on_device', ms: 0 }])) as any
  const c = base(2); c.aadhaar.fields.idNumber = '8765 4321 098'
  expect(evaluate(c, PERSONAS[2].answers).findings.map((f) => f.code)).toContain('AADHAAR_INVALID')
  const c2 = base(2); c2.bank.fields.ifsc = 'HDFC000211'
  expect(evaluate(c2, PERSONAS[2].answers).findings.map((f) => f.code)).toContain('IFSC_INVALID')
  const b = base(1); b.pan.fields.idNumber = 'BQXP4821L'
  expect(evaluate(b, PERSONAS[1].answers).findings.map((f) => f.code)).toContain('PAN_FORMAT_INVALID')
  // With formats enforced, an IFSC misread keeps its shape; the bank-vs-UAN cross-check still catches it.
  const c3 = base(2); c3.bank.fields.ifsc = 'HDFC0002111'
  expect(evaluate(c3, PERSONAS[2].answers).findings.map((f) => f.code)).toContain('BANK_ACCOUNT_MISMATCH')
})
