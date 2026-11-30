import { describe, expect, it } from 'vitest'
import { asName, findDate, parseOcr } from './ocrParse'

describe('scanned text to fields (no Gemini Nano: iPhone, Android, Safari)', () => {
  it('Aadhaar: name above DOB, gender, number; ignores the VID and Hindi noise', () => {
    const text = `DEMO NATIONAL ID
aR Tae ae
Meena Raghavan
जन्म तिथि/DOB: 14/07/1988
महिला / FEMALE
2345 6789 0124
VID: 9134 5678 2345 6789
2345 6789 0124`
    expect(parseOcr('aadhaar', text)).toEqual({ idNumber: '2345 6789 0124', dob: '1988-07-14', gender: 'F', name: 'Meena Raghavan' })
  })
  it('PAN: letters and digits the scanner confuses are fixed by position', () => {
    const text = `DEMO TAX ID CARD
Tax ID
ABCPR1Z34K
Name
MEENA RAGHAVAN
Father's Name
RAGHAVAN S
Date of Birth
14/07/1988`
    expect(parseOcr('pan', text)).toEqual({ idNumber: 'ABCPR1234K', name: 'MEENA RAGHAVAN', fatherName: 'RAGHAVAN S', dob: '1988-07-14' })
  })
  it('Bank passbook: holder, masked account, IFSC with O read for zero', () => {
    const text = `DEMO BANK
Account Holder
KARTHIK S
Account No.
XXXXXX7788
IFSC
HDFCO002211`
    expect(parseOcr('bank', text)).toEqual({ ifsc: 'HDFC0002211', accountHolder: 'KARTHIK S', accountLast4: '7788' })
  })
  it('UAN portal: label and value on one line', () => {
    const text = `Member Profile
UAN 100900800700
Name R KARTHIK
Date of Birth 05/01/1992
Gender Male
Aadhaar (linked) XXXX XXXX 0988 Verified
Bank A/c (KYC) XXXXXX7788 Pending
Bank IFSC HDFC0002211`
    expect(parseOcr('uan', text)).toEqual({ uan: '100900800700', name: 'R KARTHIK', dob: '1992-01-05', gender: 'M', aadhaarLast4: '0988', bankLast4: '7788', bankIfsc: 'HDFC0002211' })
  })
  it('never invents: unreadable text gives no fields', () => {
    expect(parseOcr('pan', 'zzz ~~ 12')).toEqual({})
  })
  it('real scanner output: faint labels missing, noise at the ends, 1 read for I', () => {
    expect(parseOcr('pan', 'DEMO TAX ID CARD\nSoman te Hanky cr. for er sang\nABCPR1234K\nMEENA RAGHAVAN\n- RAGHAVAN K\n14/07/1988 = p')).toEqual({ idNumber: 'ABCPR1234K', name: 'MEENA RAGHAVAN', fatherName: 'RAGHAVAN K', dob: '1988-07-14' })
    expect(parseOcr('bank', 'ACCOUNT HOLDER -\nARUN PRAKASH\nACCOUNT NO.\nXXXXXX6610\nIFsc\n10BA0000912 \\').ifsc).toBe('IOBA0000912')
    expect(parseOcr('aadhaar', 'y Suresh Babu\nw= fafél / DOB: 09/06/1985\n59 / MALE').name).toBe('Suresh Babu')
  })
  it('helpers', () => {
    expect(findDate('DOB: 31/13/1990')).toBeUndefined()
    expect(asName('Government of India')).toBeUndefined()
    expect(asName('aR Tae ae')).toBeUndefined()
  })
})
