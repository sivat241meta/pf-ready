import type { Answers, DocFields, DocKind } from './types'

/**
 * Fictional specimen people. Every number is invented; Aadhaar-format numbers
 * pass the checksum only so the app logic can be demonstrated.
 */
export interface Persona {
  id: 'A' | 'B' | 'C'
  label: string
  story: string
  fields: Record<DocKind, DocFields>
  answers: Answers
}

export const PERSONAS: Persona[] = [
  {
    id: 'A',
    label: 'Meena — all good',
    story: 'Everything matches. Ready to claim.',
    fields: {
      aadhaar: { name: 'Meena Raghavan', dob: '1988-07-14', gender: 'F', idNumber: '2345 6789 0124' },
      pan: { name: 'MEENA RAGHAVAN', fatherName: 'RAGHAVAN K', dob: '1988-07-14', idNumber: 'ABCPR1234K' },
      bank: { accountHolder: 'MEENA RAGHAVAN', ifsc: 'SBIN0001234', accountLast4: '4321' },
      uan: { name: 'MEENA RAGHAVAN', dob: '1988-07-14', gender: 'F', uan: '100200300400', aadhaarLast4: '0124', bankLast4: '4321', bankIfsc: 'SBIN0001234' },
    },
    answers: { claimType: 'final', exitMarked: 'yes', bankKycApproved: 'yes' },
  },
  {
    id: 'B',
    label: 'Arun — date swapped',
    story: 'Day and month are swapped in his EPFO record.',
    fields: {
      aadhaar: { name: 'Arun Prakash', dob: '1990-03-12', gender: 'M', idNumber: '4918 3726 5040' },
      pan: { name: 'ARUN PRAKASH', fatherName: 'PRAKASH S', dob: '1990-03-12', idNumber: 'BQXPP4821L' },
      bank: { accountHolder: 'ARUN PRAKASH', ifsc: 'IOBA0000912', accountLast4: '6610' },
      uan: { name: 'ARUN PRAKASH', dob: '1990-12-03', gender: 'M', uan: '100900800700', aadhaarLast4: '5040', bankLast4: '6610', bankIfsc: 'IOBA0000912' },
    },
    answers: { claimType: 'final', exitMarked: 'yes', bankKycApproved: 'yes' },
  },
  {
    id: 'C',
    label: 'Karthik — name & bank',
    story: 'Initials differ, the bank account is in another name, exit date not marked.',
    fields: {
      aadhaar: { name: 'Karthik Ramasamy', dob: '1992-01-05', gender: 'M', idNumber: '8765 4321 0988' },
      pan: { name: 'KARTHIK RAMASAMY', fatherName: 'RAMASAMY V', dob: '1992-01-05', idNumber: 'CZKPR7710Q' },
      bank: { accountHolder: 'KARTHIK S', ifsc: 'HDFC0002211', accountLast4: '7788' },
      uan: { name: 'R KARTHIK', dob: '1992-01-05', gender: 'M', uan: '100555666777', aadhaarLast4: '0988', bankLast4: '7788', bankIfsc: 'HDFC0002211' },
    },
    answers: { claimType: 'final', exitMarked: 'no', bankKycApproved: 'yes' },
  },
]

export const specimenUrl = (p: Persona['id'], k: DocKind) => `/specimens/${p}-${k}.jpg`

/** Portrait of the fictional sample worker (illustration or generated photo). */
export const personUrl = (p: Persona['id']) => `/people/${p}.svg`
