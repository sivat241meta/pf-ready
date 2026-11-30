import type { GridRow, IssueCode } from './types'

/** One plain sentence per problem: what is wrong, in words a worker uses. No values. */
export const PLAIN: Record<IssueCode, string> = {
  NAME_MISMATCH: 'Your name in EPFO is not the same as on your Aadhaar.',
  NAME_ORDER_OR_INITIALS: 'Your name is written with initials or in a different order.',
  DOB_DAY_MONTH_SWAP: 'Your birth date has the day and the month swapped.',
  DOB_MISMATCH: 'Your birth date is different between your documents.',
  GENDER_MISMATCH: 'Your gender in EPFO is not the same as on Aadhaar.',
  AADHAAR_INVALID: 'The Aadhaar number does not look valid. One digit may be wrong.',
  AADHAAR_LAST4_MISMATCH: 'EPFO has a different Aadhaar number linked to your UAN.',
  PAN_FORMAT_INVALID: 'The PAN number is not in the right format.',
  PAN_NOT_INDIVIDUAL: 'This PAN does not look like a personal PAN.',
  PAN_SURNAME_LETTER: 'The PAN letters do not match your surname. Please check it.',
  PAN_NAME_MISMATCH: 'Your name on PAN is different from Aadhaar.',
  PAN_DOB_MISMATCH: 'Your birth date on PAN is different from Aadhaar.',
  BANK_NAME_MISMATCH: 'The bank account is not in your name as written in EPFO.',
  IFSC_INVALID: 'The bank IFSC code is not in the right format.',
  BANK_ACCOUNT_MISMATCH: 'The bank account in EPFO is not the one on your passbook.',
  BANK_KYC_NOT_APPROVED: 'Your bank details are not approved by your employer yet.',
  EXIT_DATE_MISSING: 'Your employer has not marked your exit date yet.',
  MISSING_DOCUMENT: 'A document is missing, so this could not be checked.',
}

export const ROW_LABEL: Record<GridRow, string> = {
  name: 'Name',
  dob: 'Date of birth',
  gender: 'Gender',
  aadhaar: 'Aadhaar number',
  pan: 'PAN',
  bank: 'Bank account',
  exit: 'Date of exit',
}
