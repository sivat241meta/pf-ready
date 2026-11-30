import type {
  Answers,
  CellResult,
  CheckResult,
  DocEntry,
  DocKind,
  Finding,
  GridRow,
  IssueCode,
} from './types'
import {
  compareDob,
  compareNames,
  digitsOnly,
  formatDob,
  isIndividualPan,
  isMaskedAadhaar,
  isValidAadhaar,
  isValidIfsc,
  isValidPanFormat,
  last4,
  nameTokens,
  normPan,
} from './validators'

/** Rule text shown in the grid. Short, no personal data. */
export const RULE_TEXT: Record<IssueCode, string> = {
  NAME_MISMATCH: 'EPFO name must match Aadhaar for KYC',
  NAME_ORDER_OR_INITIALS: 'Initials or word order differ — Aadhaar check may fail',
  DOB_DAY_MONTH_SWAP: 'Day and month are swapped between records',
  DOB_MISMATCH: 'Date of birth must match across records',
  GENDER_MISMATCH: 'Gender must match Aadhaar',
  AADHAAR_INVALID: 'Aadhaar number fails the official checksum',
  AADHAAR_LAST4_MISMATCH: 'Aadhaar linked to UAN is a different number',
  PAN_FORMAT_INVALID: 'PAN must be 5 letters, 4 digits, then 1 letter',
  PAN_NOT_INDIVIDUAL: '4th letter of a personal PAN is P',
  PAN_SURNAME_LETTER: '5th letter of PAN is usually your surname initial',
  PAN_NAME_MISMATCH: 'PAN name differs from Aadhaar — PAN-Aadhaar link may fail',
  PAN_DOB_MISMATCH: 'PAN date of birth differs from Aadhaar',
  BANK_NAME_MISMATCH: 'Bank account name must match EPFO name',
  IFSC_INVALID: 'IFSC must be 4 letters, 0, then 6 characters',
  BANK_ACCOUNT_MISMATCH: 'Bank account in UAN differs from passbook',
  BANK_KYC_NOT_APPROVED: 'Employer must approve bank KYC',
  EXIT_DATE_MISSING: 'Date of exit must be marked for final settlement',
  MISSING_DOCUMENT: 'Add this document to complete the check',
}

/** Order used for the fix plan: things that block the claim first, root causes first. */
export const FIX_ORDER: IssueCode[] = [
  'AADHAAR_INVALID',
  'AADHAAR_LAST4_MISMATCH',
  'NAME_MISMATCH',
  'DOB_DAY_MONTH_SWAP',
  'DOB_MISMATCH',
  'GENDER_MISMATCH',
  'BANK_NAME_MISMATCH',
  'BANK_ACCOUNT_MISMATCH',
  'IFSC_INVALID',
  'BANK_KYC_NOT_APPROVED',
  'EXIT_DATE_MISSING',
  'NAME_ORDER_OR_INITIALS',
  'PAN_FORMAT_INVALID',
  'PAN_NOT_INDIVIDUAL',
  'PAN_NAME_MISMATCH',
  'PAN_DOB_MISMATCH',
  'PAN_SURNAME_LETTER',
  'MISSING_DOCUMENT',
]

const ROWS: GridRow[] = ['name', 'dob', 'gender', 'aadhaar', 'pan', 'bank', 'exit']

function emptyGrid(): CheckResult['grid'] {
  return Object.fromEntries(ROWS.map((r) => [r, {}])) as CheckResult['grid']
}

export function evaluate(docs: Partial<Record<DocKind, DocEntry>>, answers: Answers): CheckResult {
  const f: Finding[] = []
  const grid = emptyGrid()
  const add = (code: IssueCode, severity: 'warn' | 'block', row: GridRow, d: DocKind[]) =>
    f.push({ code, severity, row, docs: d, rule: RULE_TEXT[code] })
  const set = (row: GridRow, kind: DocKind, cell: CellResult) => {
    grid[row][kind] = cell
  }

  const A = docs.aadhaar?.fields
  const U = docs.uan?.fields
  const N = docs.pan?.fields
  const B = docs.bank?.fields

  for (const k of ['aadhaar', 'uan'] as DocKind[]) {
    if (!docs[k]) add('MISSING_DOCUMENT', 'block', 'name', [k])
  }

  // ---- Name: UAN vs Aadhaar is the one EPFO cares about
  if (A?.name) set('name', 'aadhaar', { value: A.name, status: 'ok' })
  if (U?.name) {
    const m = compareNames(U.name, A?.name)
    const status = m === 'exact' ? 'ok' : m === 'order_or_initials' ? 'warn' : m === 'missing' ? 'missing' : 'block'
    set('name', 'uan', { value: U.name, status })
    if (m === 'different') add('NAME_MISMATCH', 'block', 'name', ['uan', 'aadhaar'])
    if (m === 'order_or_initials') add('NAME_ORDER_OR_INITIALS', 'warn', 'name', ['uan', 'aadhaar'])
  }
  if (N?.name) {
    const m = compareNames(N.name, A?.name)
    const status = m === 'exact' ? 'ok' : m === 'missing' ? 'missing' : 'warn'
    set('name', 'pan', { value: N.name, status })
    if (m === 'different' || m === 'order_or_initials') add('PAN_NAME_MISMATCH', 'warn', 'name', ['pan', 'aadhaar'])
  }
  if (B?.accountHolder) {
    const ref = U?.name ?? A?.name
    const m = compareNames(B.accountHolder, ref)
    const status = m === 'exact' ? 'ok' : m === 'order_or_initials' ? 'warn' : m === 'missing' ? 'missing' : 'block'
    set('name', 'bank', { value: B.accountHolder, status })
    if (m === 'different') add('BANK_NAME_MISMATCH', 'block', 'name', ['bank', 'uan'])
  }

  // ---- Date of birth
  if (A?.dob) set('dob', 'aadhaar', { value: formatDob(A.dob), status: 'ok' })
  if (U?.dob) {
    const m = compareDob(U.dob, A?.dob)
    set('dob', 'uan', { value: formatDob(U.dob), status: m === 'exact' ? 'ok' : m === 'missing' ? 'missing' : 'block' })
    if (m === 'day_month_swap') add('DOB_DAY_MONTH_SWAP', 'block', 'dob', ['uan', 'aadhaar'])
    if (m === 'different') add('DOB_MISMATCH', 'block', 'dob', ['uan', 'aadhaar'])
  }
  if (N?.dob) {
    const m = compareDob(N.dob, A?.dob)
    set('dob', 'pan', { value: formatDob(N.dob), status: m === 'exact' ? 'ok' : m === 'missing' ? 'missing' : 'warn' })
    if (m === 'day_month_swap' || m === 'different') add('PAN_DOB_MISMATCH', 'warn', 'dob', ['pan', 'aadhaar'])
  }

  // ---- Gender
  if (A?.gender) set('gender', 'aadhaar', { value: A.gender, status: 'ok' })
  if (U?.gender) {
    const bad = A?.gender && U.gender !== A.gender
    set('gender', 'uan', { value: U.gender, status: !A?.gender ? 'missing' : bad ? 'block' : 'ok' })
    if (bad) add('GENDER_MISMATCH', 'block', 'gender', ['uan', 'aadhaar'])
  }

  // ---- Aadhaar number
  if (A?.idNumber) {
    const masked = isMaskedAadhaar(A.idNumber)
    const valid = masked || isValidAadhaar(A.idNumber)
    set('aadhaar', 'aadhaar', { value: 'XXXX XXXX ' + (last4(A.idNumber) ?? '????'), status: valid ? 'ok' : 'block' })
    if (!valid) add('AADHAAR_INVALID', 'block', 'aadhaar', ['aadhaar'])
  }
  if (U?.aadhaarLast4) {
    const a4 = last4(A?.idNumber)
    const u4 = last4(U.aadhaarLast4)
    const bad = a4 && u4 && a4 !== u4
    set('aadhaar', 'uan', { value: 'XXXX XXXX ' + (u4 ?? '????'), status: !a4 ? 'missing' : bad ? 'block' : 'ok' })
    if (bad) add('AADHAAR_LAST4_MISMATCH', 'block', 'aadhaar', ['uan', 'aadhaar'])
  }

  // ---- PAN
  if (N?.idNumber) {
    const pan = normPan(N.idNumber)
    let status: CellResult['status'] = 'ok'
    if (!isValidPanFormat(pan)) {
      add('PAN_FORMAT_INVALID', 'warn', 'pan', ['pan'])
      status = 'warn'
    } else {
      if (!isIndividualPan(pan)) {
        add('PAN_NOT_INDIVIDUAL', 'warn', 'pan', ['pan'])
        status = 'warn'
      }
      const tokens = nameTokens(N.name ?? A?.name)
      const surname = tokens.filter((t) => t.length > 1).at(-1)
      if (surname && pan.charAt(4) !== surname.charAt(0) && !tokens.some((t) => t.charAt(0) === pan.charAt(4))) {
        add('PAN_SURNAME_LETTER', 'warn', 'pan', ['pan'])
        status = 'warn'
      }
    }
    set('pan', 'pan', { value: pan.slice(0, 2) + 'XXX' + pan.slice(5, 9).replace(/\d/g, 'X') + pan.slice(-1), status })
  }

  // ---- Bank
  if (B) {
    const ifsc = B.ifsc?.toUpperCase().replace(/\s/g, '')
    let status: CellResult['status'] = 'ok'
    if (ifsc && !isValidIfsc(ifsc)) {
      add('IFSC_INVALID', 'block', 'bank', ['bank'])
      status = 'block'
    }
    const b4 = last4(B.accountLast4)
    const u4 = last4(U?.bankLast4)
    const uIfsc = U?.bankIfsc?.toUpperCase().replace(/\s/g, '')
    if ((b4 && u4 && b4 !== u4) || (ifsc && uIfsc && ifsc !== uIfsc)) {
      add('BANK_ACCOUNT_MISMATCH', 'block', 'bank', ['bank', 'uan'])
      status = 'block'
    }
    set('bank', 'bank', { value: `${ifsc ?? '—'} · ••${b4 ?? '??'}`, status })
    if (U?.bankLast4 || U?.bankIfsc)
      set('bank', 'uan', { value: `${uIfsc ?? '—'} · ••${u4 ?? '??'}`, status: status === 'block' ? 'block' : 'ok' })
  }
  if (answers.bankKycApproved === 'no') add('BANK_KYC_NOT_APPROVED', 'block', 'bank', ['uan'])
  if (answers.bankKycApproved === 'unknown') add('BANK_KYC_NOT_APPROVED', 'warn', 'bank', ['uan'])

  // ---- Exit date (final settlement only)
  if (answers.claimType === 'final') {
    const st = answers.exitMarked === 'yes' ? 'ok' : answers.exitMarked === 'no' ? 'block' : 'warn'
    set('exit', 'uan', { value: answers.exitMarked === 'yes' ? 'Marked' : answers.exitMarked === 'no' ? 'Not marked' : 'Not sure', status: st })
    if (answers.exitMarked !== 'yes') add('EXIT_DATE_MISSING', st === 'block' ? 'block' : 'warn', 'exit', ['uan'])
  } else {
    set('exit', 'uan', { status: 'na' })
  }

  f.sort((a, b) => FIX_ORDER.indexOf(a.code) - FIX_ORDER.indexOf(b.code))
  const blocks = f.filter((x) => x.severity === 'block').length
  const warns = f.filter((x) => x.severity === 'warn').length
  const score = Math.max(0, 100 - blocks * 25 - warns * 8)
  return { findings: f, grid, score, ready: blocks === 0 }
}

/** Issue codes only — this is the ONLY thing ever sent to the cloud. */
export function cloudPayload(r: CheckResult): IssueCode[] {
  return [...new Set(r.findings.map((x) => x.code))]
}

export { digitsOnly }
