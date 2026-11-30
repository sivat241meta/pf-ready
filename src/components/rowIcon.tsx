import type { ReactNode } from 'react'
import type { GridRow, IssueCode } from '../lib/types'
import { BankIcon, CalendarIcon, CardIcon, ExitIcon, IdIcon, ShieldIcon, UserIcon } from './ui'

export const ROW_ICON: Record<GridRow, ReactNode> = {
  name: <UserIcon />,
  dob: <CalendarIcon />,
  gender: <UserIcon />,
  aadhaar: <IdIcon />,
  pan: <CardIcon />,
  bank: <BankIcon />,
  exit: <ExitIcon />,
}

/** Icon for a problem: KYC gets a shield; everything else follows its row. */
export function issueIcon(code: IssueCode, row: GridRow | undefined): ReactNode {
  if (code === 'BANK_KYC_NOT_APPROVED') return <ShieldIcon />
  if (code.startsWith('BANK_') || code === 'IFSC_INVALID') return <BankIcon />
  if (code.startsWith('PAN_')) return <CardIcon />
  if (code.startsWith('AADHAAR_')) return <IdIcon />
  if (code.startsWith('DOB_')) return <CalendarIcon />
  if (code === 'EXIT_DATE_MISSING') return <ExitIcon />
  return row ? ROW_ICON[row] : <ShieldIcon />
}
