import { describe, expect, it } from 'vitest'
import {
  compareDob,
  compareNames,
  isIndividualPan,
  isValidAadhaar,
  isValidIfsc,
  isValidPanFormat,
  last4,
  toIsoDate,
} from './validators'

describe('Aadhaar', () => {
  it('accepts Verhoeff-valid numbers', () => {
    expect(isValidAadhaar('2345 6789 0124')).toBe(true)
    expect(isValidAadhaar('491837265040')).toBe(true)
    expect(isValidAadhaar('876543210988')).toBe(true)
  })
  it('rejects a wrong check digit, 0/1 first digit, wrong length', () => {
    expect(isValidAadhaar('234567890125')).toBe(false)
    expect(isValidAadhaar('123456789012')).toBe(false)
    expect(isValidAadhaar('23456789012')).toBe(false)
  })
  it('reads last 4 from masked numbers', () => {
    expect(last4('XXXX XXXX 0124')).toBe('0124')
  })
})

describe('PAN and IFSC', () => {
  it('checks PAN format and individual type', () => {
    expect(isValidPanFormat('abcpk1234d')).toBe(true)
    expect(isValidPanFormat('ABCPK12345')).toBe(false)
    expect(isIndividualPan('ABCPK1234D')).toBe(true)
    expect(isIndividualPan('ABCCK1234D')).toBe(false)
  })
  it('checks IFSC format', () => {
    expect(isValidIfsc('SBIN0001234')).toBe(true)
    expect(isValidIfsc('SBIN1001234')).toBe(false)
  })
})

describe('compareNames', () => {
  it('exact ignoring case, dots and honorifics', () => {
    expect(compareNames('Meena Raghavan', 'MEENA RAGHAVAN')).toBe('exact')
    expect(compareNames('Smt. Meena Raghavan', 'meena raghavan')).toBe('exact')
  })
  it('order or initials', () => {
    expect(compareNames('Karthik R', 'R Karthik')).toBe('order_or_initials')
    expect(compareNames('R. Karthik', 'Karthik Ramasamy')).toBe('order_or_initials')
    expect(compareNames('Selvi M', 'SELVI MURUGAN')).toBe('order_or_initials')
  })
  it('different people or a missing word', () => {
    expect(compareNames('Meena Raghavan', 'Meera Raghavan')).toBe('different')
    expect(compareNames('Karthik', 'Karthik Ramasamy')).toBe('different')
  })
  it('missing', () => {
    expect(compareNames('', 'Karthik')).toBe('missing')
  })
})

describe('dates', () => {
  it('converts Indian formats to ISO and rejects impossible dates', () => {
    expect(toIsoDate('03/12/1990')).toBe('1990-12-03')
    expect(toIsoDate('3-7-1985')).toBe('1985-07-03')
    expect(toIsoDate('1990-12-03')).toBe('1990-12-03')
    expect(toIsoDate('31/02/1990')).toBeUndefined()
  })
  it('spots a day/month swap', () => {
    expect(compareDob('1990-03-12', '1990-12-03')).toBe('day_month_swap')
    expect(compareDob('1990-03-12', '1991-03-12')).toBe('different')
    expect(compareDob('1990-03-12', '1990-03-12')).toBe('exact')
  })
})
