import type { IssueCode } from './types'

export interface FixStep {
  code: IssueCode
  title: string
  body: string
  where: string
  /** Who has to act. */
  who: 'You' | 'You + employer' | 'Aadhaar centre' | 'Bank' | 'Income Tax portal'
}

/**
 * Built-in English fix steps. Written from public EPFO / UIDAI / Income Tax
 * guidance (see docs/sources.md). Used offline and as the base for translation.
 * No personal data: steps talk about fields, never values.
 */
export const FIX_EN: Record<IssueCode, FixStep> = {
  AADHAAR_INVALID: {
    code: 'AADHAAR_INVALID',
    title: 'Re-check your Aadhaar number',
    body: 'The number read from the card fails the official Aadhaar checksum, so one digit is probably misread or mistyped. Retake the photo or type the number again.',
    where: 'This app',
    who: 'You',
  },
  AADHAAR_LAST4_MISMATCH: {
    code: 'AADHAAR_LAST4_MISMATCH',
    title: 'A different Aadhaar is linked to your UAN',
    body: 'The Aadhaar seeded in your UAN does not end with the same 4 digits as your card. Ask your employer to correct the Aadhaar in your KYC, or raise a grievance with EPFO before you claim.',
    where: 'EPFO member portal → Manage → KYC, or EPFiGMS grievance',
    who: 'You + employer',
  },
  NAME_MISMATCH: {
    code: 'NAME_MISMATCH',
    title: 'Make your EPFO name match Aadhaar exactly',
    body: 'EPFO verifies your name against Aadhaar. Request a correction so your UAN name is written exactly as on Aadhaar. Your employer approves it. If your employer has closed, use the Joint Declaration process.',
    where: 'EPFO member portal → Manage → Modify Basic Details',
    who: 'You + employer',
  },
  DOB_DAY_MONTH_SWAP: {
    code: 'DOB_DAY_MONTH_SWAP',
    title: 'Fix the swapped day and month in your date of birth',
    body: 'Your two records show the same date with day and month swapped. First decide which record is wrong. If Aadhaar is wrong, update it at an Aadhaar centre first. To correct EPFO, attach a date-of-birth proof such as a birth certificate, school certificate, passport or PAN. EPFO no longer accepts Aadhaar as date-of-birth proof.',
    where: 'EPFO member portal → Manage → Modify Basic Details',
    who: 'You + employer',
  },
  DOB_MISMATCH: {
    code: 'DOB_MISMATCH',
    title: 'Make your date of birth the same everywhere',
    body: 'Your date of birth differs between records. Decide which one is right. If Aadhaar is wrong, update it at an Aadhaar centre first. To correct EPFO, attach a date-of-birth proof such as a birth certificate, school certificate, passport or PAN. Aadhaar is no longer accepted as date-of-birth proof.',
    where: 'EPFO member portal → Manage → Modify Basic Details',
    who: 'You + employer',
  },
  GENDER_MISMATCH: {
    code: 'GENDER_MISMATCH',
    title: 'Correct your gender in EPFO',
    body: 'Gender in your UAN must match Aadhaar. Request the change and your employer approves it.',
    where: 'EPFO member portal → Manage → Modify Basic Details',
    who: 'You + employer',
  },
  BANK_NAME_MISMATCH: {
    code: 'BANK_NAME_MISMATCH',
    title: 'Use a bank account in your EPFO name',
    body: 'Claims are paid only to an account whose holder name matches your EPFO name. Update the name with your bank, or add an account where the name already matches, then update bank KYC.',
    where: 'Your bank, then EPFO portal → Manage → KYC → Bank',
    who: 'Bank',
  },
  BANK_ACCOUNT_MISMATCH: {
    code: 'BANK_ACCOUNT_MISMATCH',
    title: 'Your UAN has a different bank account',
    body: 'The bank account or IFSC in your UAN is not the one on your passbook. Update bank KYC with the account you want the money in, and get it approved.',
    where: 'EPFO member portal → Manage → KYC → Bank',
    who: 'You + employer',
  },
  IFSC_INVALID: {
    code: 'IFSC_INVALID',
    title: 'Check the IFSC code',
    body: 'A valid IFSC has 4 letters, then 0, then 6 letters or numbers. Copy it from your passbook or cheque again.',
    where: 'This app, then EPFO KYC',
    who: 'You',
  },
  BANK_KYC_NOT_APPROVED: {
    code: 'BANK_KYC_NOT_APPROVED',
    title: 'Get your bank KYC approved',
    body: 'Your bank details must show as approved in KYC before a claim can be paid. If it shows pending, ask your employer to approve it.',
    where: 'EPFO member portal → Manage → KYC',
    who: 'You + employer',
  },
  EXIT_DATE_MISSING: {
    code: 'EXIT_DATE_MISSING',
    title: 'Get your date of exit marked',
    body: 'A final settlement needs your date of exit. Your employer marks it. If two months have passed since you left, you can mark it yourself.',
    where: 'EPFO member portal → Manage → Mark Exit',
    who: 'You + employer',
  },
  NAME_ORDER_OR_INITIALS: {
    code: 'NAME_ORDER_OR_INITIALS',
    title: 'Write your name the same way as Aadhaar',
    body: 'Your names match but initials or word order differ. Aadhaar verification can still fail on this. Safest: correct the UAN name to the exact Aadhaar spelling.',
    where: 'EPFO member portal → Manage → Modify Basic Details',
    who: 'You + employer',
  },
  PAN_FORMAT_INVALID: {
    code: 'PAN_FORMAT_INVALID',
    title: 'Re-check your PAN',
    body: 'A PAN has 5 letters, 4 numbers and 1 letter. Retake the photo or type it again.',
    where: 'This app',
    who: 'You',
  },
  PAN_NOT_INDIVIDUAL: {
    code: 'PAN_NOT_INDIVIDUAL',
    title: 'This does not look like a personal PAN',
    body: 'The 4th letter of a personal PAN is P. Make sure you added your own PAN, not a company or firm PAN.',
    where: 'This app',
    who: 'You',
  },
  PAN_NAME_MISMATCH: {
    code: 'PAN_NAME_MISMATCH',
    title: 'Check your PAN–Aadhaar link',
    body: 'Your PAN name differs from Aadhaar. If PAN and Aadhaar are not linked, tax deducted on an early PF withdrawal can be higher. Check the link status.',
    where: 'Income Tax e-filing portal → Link Aadhaar Status',
    who: 'Income Tax portal',
  },
  PAN_DOB_MISMATCH: {
    code: 'PAN_DOB_MISMATCH',
    title: 'PAN date of birth differs from Aadhaar',
    body: 'A different date of birth can stop PAN–Aadhaar linking. Check the link status and correct whichever record is wrong.',
    where: 'Income Tax e-filing portal → Link Aadhaar Status',
    who: 'Income Tax portal',
  },
  PAN_SURNAME_LETTER: {
    code: 'PAN_SURNAME_LETTER',
    title: 'Double-check the PAN belongs to you',
    body: 'The 5th letter of a personal PAN is usually the first letter of the surname. Yours does not match any part of the name. This is often fine, but check you added the right card.',
    where: 'This app',
    who: 'You',
  },
  MISSING_DOCUMENT: {
    code: 'MISSING_DOCUMENT',
    title: 'Add your Aadhaar and UAN profile',
    body: 'The check needs at least your Aadhaar and your UAN profile screenshot.',
    where: 'This app',
    who: 'You',
  },
}

export type Lang = 'en' | 'ta' | 'hi' | 'te' | 'kn' | 'ml' | 'mr' | 'bn'

/** Each language in its own script, as the user would look for it. */
export const LANG_LABEL: Record<Lang, string> = {
  en: 'English',
  ta: 'தமிழ்',
  hi: 'हिन्दी',
  te: 'తెలుగు',
  kn: 'ಕನ್ನಡ',
  ml: 'മലയാളം',
  mr: 'मराठी',
  bn: 'বাংলা',
}

/** English name of each language, for prompts and the privacy receipt. */
export const LANG_NAME: Record<Lang, string> = {
  en: 'English',
  ta: 'Tamil',
  hi: 'Hindi',
  te: 'Telugu',
  kn: 'Kannada',
  ml: 'Malayalam',
  mr: 'Marathi',
  bn: 'Bengali',
}
