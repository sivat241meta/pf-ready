import { FIX_EN } from './fixplan'
import { RULE_TEXT } from './rules'
import type { DocEntry, DocKind, IssueCode } from './types'
import { formatDob, last4 } from './validators'

/**
 * "Cloud writes, device fills": Gemini in the cloud writes the request to the employer from issue
 * codes only, using these placeholders. The values are filled in on this device and never sent.
 */
export const PLACEHOLDERS = ['FULL_NAME', 'UAN', 'AADHAAR_LAST4', 'DOB_AADHAAR', 'DOB_EPFO', 'BANK_LAST4', 'IFSC', 'TODAY'] as const
export type Placeholder = (typeof PLACEHOLDERS)[number]

export function buildLetterPrompt(codes: IssueCode[]): string {
  const problems = codes.map((c, i) => `${i + 1}) ${RULE_TEXT[c]}. Fix: ${FIX_EN[c].title} (${FIX_EN[c].where}).`).join(' ')
  return [
    "Write a short, polite, formal request from an Indian provident fund member to their employer's HR team.",
    'They want HR to help correct or approve these EPFO record problems before they file a withdrawal claim:',
    problems,
    `For every personal detail use ONLY these placeholders, written exactly like this: ${PLACEHOLDERS.map((p) => `{{${p}}}`).join(', ')}.`,
    'Never write a real name, number or date yourself.',
    'Start the body with "Dear HR team," and end it with "Regards," then {{FULL_NAME}} then "UAN: {{UAN}}" on separate lines.',
    'Mention {{DOB_AADHAAR}} and {{DOB_EPFO}} only if a date of birth problem is listed. The body must be under 170 words, in plain English.',
    'Return JSON {"subject": "...", "body": "..."}.',
  ].join('\n')
}

export type Part = { text: string } | { key: string; value: string; known: boolean }

/** Values from the user's own documents, looked up on this device. */
export function letterValues(docs: Partial<Record<DocKind, DocEntry>>, today = new Date()): Record<Placeholder, string | undefined> {
  const a = docs.aadhaar?.fields
  const u = docs.uan?.fields
  const b = docs.bank?.fields
  return {
    FULL_NAME: a?.name ?? u?.name,
    UAN: u?.uan,
    AADHAAR_LAST4: (a?.idNumber && last4(a.idNumber)) || u?.aadhaarLast4,
    DOB_AADHAAR: a?.dob ? formatDob(a.dob) : undefined,
    DOB_EPFO: u?.dob ? formatDob(u.dob) : undefined,
    BANK_LAST4: b?.accountLast4 ?? u?.bankLast4,
    IFSC: b?.ifsc ?? u?.bankIfsc,
    TODAY: today.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
  }
}

/** Split a template into text and filled-in values, so the UI can highlight what was filled on device. */
export function fillLetter(template: string, values: Partial<Record<string, string | undefined>>): Part[] {
  const out: Part[] = []
  for (const piece of template.split(/(\{\{[A-Z0-9_]+\}\})/)) {
    const m = piece.match(/^\{\{([A-Z0-9_]+)\}\}$/)
    if (!m) {
      if (piece) out.push({ text: piece })
      continue
    }
    const v = values[m[1]]
    out.push(v ? { key: m[1], value: v, known: true } : { key: m[1], value: `[${m[1].toLowerCase().replace(/_/g, ' ')}]`, known: false })
  }
  return out
}

export function partsToText(parts: Part[]): string {
  return parts.map((p) => ('text' in p ? p.text : p.value)).join('')
}

/** Put the greeting, paragraphs and sign-off on their own lines, whatever the model returned. */
export function tidyLetter(body: string): string {
  return body
    .replace(/\r/g, '')
    .replace(/^\s*(Dear HR team,)\s*/i, '$1\n\n')
    .replace(/\s*(Regards,)\s*/i, '\n\n$1\n')
    .replace(/(\{\{FULL_NAME\}\})\s*(UAN:)/, '$1\n$2')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
