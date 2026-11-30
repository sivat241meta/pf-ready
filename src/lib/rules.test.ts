import { describe, expect, it } from 'vitest'
import { cloudPayload, evaluate } from './rules'
import { PERSONAS } from './samples'
import type { Answers, DocEntry, DocKind } from './types'

const doc = (kind: DocKind, fields: DocEntry['fields']): DocEntry => ({ kind, fields, source: 'manual', ms: 0 })
const ok: Answers = { claimType: 'final', exitMarked: 'yes', bankKycApproved: 'yes' }

// Persona A — everything matches (fictional specimen data)
const A = {
  aadhaar: doc('aadhaar', { name: 'Meena Raghavan', dob: '1988-07-14', gender: 'F', idNumber: '2345 6789 0124' }),
  pan: doc('pan', { name: 'MEENA RAGHAVAN', dob: '1988-07-14', idNumber: 'ABCPR1234K' }),
  bank: doc('bank', { accountHolder: 'Meena Raghavan', ifsc: 'SBIN0001234', accountLast4: '4321' }),
  uan: doc('uan', { name: 'MEENA RAGHAVAN', dob: '1988-07-14', gender: 'F', aadhaarLast4: 'XXXXXXXX0124', bankLast4: '4321', bankIfsc: 'SBIN0001234' }),
}

describe('evaluate', () => {
  it('persona A is ready to claim', () => {
    const r = evaluate(A, ok)
    expect(r.findings).toEqual([])
    expect(r.ready).toBe(true)
    expect(r.score).toBe(100)
  })

  it('persona B: day/month swap blocks the claim', () => {
    const b = evaluate(
      {
        ...A,
        aadhaar: doc('aadhaar', { ...A.aadhaar.fields, dob: '1990-03-12' }),
        pan: doc('pan', { ...A.pan.fields, dob: '1990-03-12' }),
        uan: doc('uan', { ...A.uan.fields, dob: '1990-12-03' }),
      },
      ok,
    )
    expect(b.ready).toBe(false)
    expect(b.findings.map((x) => x.code)).toEqual(['DOB_DAY_MONTH_SWAP'])
    expect(b.grid.dob.uan?.status).toBe('block')
  })

  it('persona C: initials, bank name and exit date', () => {
    const c = evaluate(
      {
        aadhaar: doc('aadhaar', { name: 'Karthik Ramasamy', dob: '1992-01-05', gender: 'M', idNumber: '491837265040' }),
        uan: doc('uan', { name: 'R Karthik', dob: '1992-01-05', gender: 'M', aadhaarLast4: '5040', bankLast4: '7788', bankIfsc: 'HDFC0002211' }),
        bank: doc('bank', { accountHolder: 'Karthik S', ifsc: 'HDFC0002211', accountLast4: '7788' }),
      },
      { claimType: 'final', exitMarked: 'no', bankKycApproved: 'yes' },
    )
    const codes = c.findings.map((x) => x.code)
    expect(codes).toContain('NAME_ORDER_OR_INITIALS')
    expect(codes).toContain('BANK_NAME_MISMATCH')
    expect(codes).toContain('EXIT_DATE_MISSING')
    expect(codes.indexOf('BANK_NAME_MISMATCH')).toBeLessThan(codes.indexOf('NAME_ORDER_OR_INITIALS'))
    expect(c.ready).toBe(false)
  })

  it('flags an invalid Aadhaar and a different Aadhaar on the UAN', () => {
    const r = evaluate(
      { ...A, aadhaar: doc('aadhaar', { ...A.aadhaar.fields, idNumber: '234567890125' }), uan: doc('uan', { ...A.uan.fields, aadhaarLast4: '9999' }) },
      ok,
    )
    const codes = r.findings.map((x) => x.code)
    expect(codes).toContain('AADHAAR_INVALID')
    expect(codes).toContain('AADHAAR_LAST4_MISMATCH')
  })

  it('PAN checks are warnings, not blockers', () => {
    const r = evaluate({ ...A, pan: doc('pan', { ...A.pan.fields, idNumber: 'ABCCX1234K' }) }, ok)
    expect(r.ready).toBe(true)
    expect(r.findings.map((x) => x.code)).toEqual(['PAN_NOT_INDIVIDUAL', 'PAN_SURNAME_LETTER'])
  })

  it('missing core documents block', () => {
    const r = evaluate({ pan: A.pan }, ok)
    expect(r.findings.filter((x) => x.code === 'MISSING_DOCUMENT')).toHaveLength(2)
  })

  it('the cloud payload holds issue codes only — never names, numbers or dates', () => {
    const c = evaluate(
      { ...A, uan: doc('uan', { ...A.uan.fields, name: 'Meera Raghavan', dob: '1988-07-15' }) },
      { claimType: 'final', exitMarked: 'unknown', bankKycApproved: 'unknown' },
    )
    const payload = JSON.stringify(cloudPayload(c))
    expect(payload).not.toMatch(/meen|meer|ragh|1988|0124|4321|ABCP|SBIN/i)
    expect(cloudPayload(c)).toEqual(['NAME_MISMATCH', 'DOB_MISMATCH', 'BANK_NAME_MISMATCH', 'BANK_KYC_NOT_APPROVED', 'EXIT_DATE_MISSING'])
  })
})

describe('the five sample workers', () => {
  const run = (id: string) => {
    const p = PERSONAS.find((x) => x.id === id)!
    const docs = Object.fromEntries(Object.entries(p.fields).map(([k, f]) => [k, { kind: k, fields: f, source: 'on_device', ms: 0 }])) as never
    return evaluate(docs, p.answers)
  }
  it('Meena and Divya (masked Aadhaar) are ready', () => {
    expect(run('A').ready).toBe(true)
    expect(run('D').ready).toBe(true)
    expect(run('D').findings).toEqual([])
  })
  it('Suresh: different Aadhaar linked, gender wrong in EPFO, bank KYC not approved', () => {
    const codes = run('E').findings.map((f) => f.code)
    expect(codes).toEqual(expect.arrayContaining(['AADHAAR_LAST4_MISMATCH', 'GENDER_MISMATCH', 'BANK_KYC_NOT_APPROVED']))
    expect(run('E').ready).toBe(false)
  })
})
