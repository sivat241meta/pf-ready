export type DocKind = 'aadhaar' | 'pan' | 'bank' | 'uan'

/** Where a value or a step came from. Matches Firebase AI Logic InferenceSource plus our own. */
export type Source = 'on_device' | 'in_cloud' | 'manual' | 'code'

export type Gender = 'M' | 'F' | 'T'

/** Fields we read from each document. Dates are ISO YYYY-MM-DD. */
export interface DocFields {
  name?: string
  dob?: string
  gender?: Gender
  /** Aadhaar (12 digits, may be masked as XXXXXXXX1234) or PAN (AAAAA9999A). */
  idNumber?: string
  fatherName?: string
  /** Bank passbook / cheque */
  accountHolder?: string
  ifsc?: string
  accountLast4?: string
  /** UAN profile */
  uan?: string
  aadhaarLast4?: string
  bankLast4?: string
  bankIfsc?: string
}

export interface DocEntry {
  kind: DocKind
  fields: DocFields
  source: Source
  ms: number
}

export type Answer = 'yes' | 'no' | 'unknown'

export interface Answers {
  claimType: 'final' | 'advance'
  exitMarked: Answer
  bankKycApproved: Answer
}

export type Severity = 'ok' | 'warn' | 'block'

export type IssueCode =
  | 'NAME_MISMATCH'
  | 'NAME_ORDER_OR_INITIALS'
  | 'DOB_DAY_MONTH_SWAP'
  | 'DOB_MISMATCH'
  | 'GENDER_MISMATCH'
  | 'AADHAAR_INVALID'
  | 'AADHAAR_LAST4_MISMATCH'
  | 'PAN_FORMAT_INVALID'
  | 'PAN_NOT_INDIVIDUAL'
  | 'PAN_SURNAME_LETTER'
  | 'PAN_NAME_MISMATCH'
  | 'PAN_DOB_MISMATCH'
  | 'BANK_NAME_MISMATCH'
  | 'IFSC_INVALID'
  | 'BANK_ACCOUNT_MISMATCH'
  | 'BANK_KYC_NOT_APPROVED'
  | 'EXIT_DATE_MISSING'
  | 'MISSING_DOCUMENT'

export interface Finding {
  code: IssueCode
  severity: Exclude<Severity, 'ok'>
  /** Which row of the match grid this belongs to. */
  row: GridRow
  docs: DocKind[]
  /** Short rule text shown beside the cell (no personal data). */
  rule: string
}

export type GridRow = 'name' | 'dob' | 'gender' | 'aadhaar' | 'pan' | 'bank' | 'exit'

export interface CellResult {
  value?: string
  status: Severity | 'missing' | 'na'
}

export interface CheckResult {
  findings: Finding[]
  grid: Record<GridRow, Partial<Record<DocKind, CellResult>>>
  score: number
  ready: boolean
}
