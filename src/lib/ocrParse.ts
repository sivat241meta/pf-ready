import type { DocFields, DocKind, Gender } from './types'
import { pickAadhaar } from './ai'

/**
 * Turns plain scanned text (from the on-device text scanner) into fields, with fixed rules.
 * Used where Gemini Nano is not available (iPhone, Android, Safari, Firefox). Runs on the device.
 */

const STOP =
  /government|india|unique|authority|income|tax\b|department|demo|specimen|card|bank|branch|account|ifsc|date|birth|\bdob\b|\bmale\b|female|father|\bname\b|signature|address|enrol|\bvid\b|\buan\b|member|profile|portal|aadhaar|kyc|gender|passbook|savings|holder|valid|software|testing|only|identity|permanent|number|issue|download|help|www|http/i

const clean = (l: string) =>
  l
    .replace(/[|_~`"“”‘’«»—–]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export function toLines(text: string): string[] {
  return text.split(/\r?\n/).map(clean).filter(Boolean)
}

/** DD/MM/YYYY (also - or .) to YYYY-MM-DD, if it is a real date. */
export function findDate(s: string): string | undefined {
  const m = s.replace(/[oO]/g, '0').match(/(\d{2})\s*[/\-.]\s*(\d{2})\s*[/\-.]\s*((?:19|20)\d{2})/)
  if (!m) return undefined
  const [d, mo, y] = [Number(m[1]), Number(m[2]), m[3]]
  if (d < 1 || d > 31 || mo < 1 || mo > 12) return undefined
  return `${y}-${m[2]}-${m[1]}`
}

/** A person's name in English letters: 2–4 words, letters, dots and spaces only, no label words. */
export function asName(s: string | undefined): string | undefined {
  if (!s) return undefined
  const v = s
    .replace(/^[^A-Za-z]+|[^A-Za-z.]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!/^[A-Za-z][A-Za-z. ]{1,48}$/.test(v) || STOP.test(v)) return undefined
  const words = v.split(' ').filter((w) => w.replace(/\./g, '').length > 0)
  // Scanner noise at the ends ("y Suresh Babu", "KARTHIK S p"): names start with a capital letter.
  while (words.length > 1 && /^[a-z]{1,2}$/.test(words[0])) words.shift()
  while (words.length > 1 && /^[a-z]{1,2}$/.test(words[words.length - 1])) words.pop()
  if (words.length < 1 || words.length > 5) return undefined
  if (words.length === 1 && words[0].length < 3) return undefined
  // Mostly real words: scanner noise from other scripts looks like "aR Tae ae".
  // In a name written in CAPITALS, a mixed-case word at the end is noise ("RAMASAMY Vv").
  const caps = words.filter((w) => w.length > 1 && w === w.toUpperCase()).length
  if (caps >= 1 && caps >= words.length - 1) while (words.length > 1 && words[words.length - 1] !== words[words.length - 1].toUpperCase()) words.pop()
  // Every word of a printed name starts with a capital letter.
  if (!words.every((w) => /^[A-Z]/.test(w))) return undefined
  return words.join(' ')
}

/** The text after a label on the same line, or the next line. */
function after(lines: string[], label: RegExp, accept: (s: string) => string | undefined): string | undefined {
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(label)
    if (!m) continue
    const rest = lines[i].slice((m.index ?? 0) + m[0].length).replace(/^[\s:.\-/]+/, '')
    const same = rest && accept(rest)
    if (same) return same
    for (let j = i + 1; j <= Math.min(i + 2, lines.length - 1); j++) {
      const next = accept(lines[j])
      if (next) return next
    }
  }
  return undefined
}

function findGender(text: string): Gender | undefined {
  const t = text.toUpperCase()
  if (/\bFEMALE\b|\bFEMA1E\b/.test(t)) return 'F'
  if (/\bTRANSGENDER\b/.test(t)) return 'T'
  if (/\bMALE\b/.test(t)) return 'M'
  return undefined
}

/** Fix letters/digits the scanner confuses, by position. */
function fixPan(token: string): string | undefined {
  const t = token.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (t.length !== 10) return undefined
  const toL: Record<string, string> = { '0': 'O', '1': 'I', '2': 'Z', '5': 'S', '8': 'B', '6': 'G' }
  const toD: Record<string, string> = { O: '0', D: '0', Q: '0', I: '1', L: '1', Z: '2', S: '5', B: '8', G: '6' }
  const fixed = t
    .split('')
    .map((c, i) => (i < 5 || i === 9 ? (toL[c] ?? c) : (toD[c] ?? c)))
    .join('')
  return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(fixed) ? fixed : undefined
}

export function findIfsc(text: string): string | undefined {
  const toL: Record<string, string> = { '0': 'O', '1': 'I', '5': 'S', '8': 'B', '2': 'Z' }
  for (const m of text.toUpperCase().matchAll(/\b([A-Z0-9]{4})\s?([0O])\s?([A-Z0-9]{6})\b/g)) {
    const bank = m[1].replace(/[01582]/g, (c) => toL[c])
    if (/^[A-Z]{4}$/.test(bank) && /[A-Z]/.test(m[1])) return `${bank}0${m[3]}`
  }
  return undefined
}

/** Last 4 digits of the longest digit-or-X run on a line (account numbers are often masked). */
function last4Of(line: string | undefined): string | undefined {
  if (!line) return undefined
  const runs = [...line.toUpperCase().replace(/[oO](?=\d)|(?<=\d)[oO]/g, '0').matchAll(/[0-9X*•]{6,}|(?:[0-9X*•]{4}\s){1,3}[0-9]{4}/g)].map((m) => m[0].replace(/\s/g, ''))
  const best = runs.sort((a, b) => b.length - a.length)[0]
  const d = best?.match(/(\d{4})$/)
  return d?.[1]
}

export function parseOcr(kind: DocKind, text: string): DocFields {
  const lines = toLines(text)
  const all = lines.join('\n')
  const f: DocFields = {}

  if (kind === 'aadhaar') {
    f.idNumber = pickAadhaar(lines.map((l) => l.replace(/(?<=\d)[oO]|[oO](?=\d)/g, '0')))
    const dobIdx = lines.findIndex((l) => /DOB|D0B|Birth|जन्म/i.test(l) && findDate(l))
    const anyDate = lines.findIndex((l) => findDate(l))
    const di = dobIdx >= 0 ? dobIdx : anyDate
    if (di >= 0) f.dob = findDate(lines[di])
    f.gender = findGender(all)
    // The English name is printed just above the date of birth.
    for (let i = di - 1; i >= Math.max(0, di - 3) && !f.name; i--) f.name = asName(lines[i])
    f.name ??= after(lines, /\bname\b/i, asName)
  }

  if (kind === 'pan') {
    const tokens = all.split(/[\s:]+/)
    f.idNumber = tokens.map(fixPan).find(Boolean)
    f.name = after(lines, /(?<!father'?s?\s)\bname\b(?!\s*of)/i, asName)
    f.fatherName = after(lines, /father'?s?\s*name/i, asName)
    f.dob = findDate(lines.find((l) => /birth|DOB/i.test(l) && findDate(l)) ?? '') ?? lines.map(findDate).find(Boolean)
    if (f.name && f.fatherName && f.name === f.fatherName) f.name = undefined
    if (!f.name || !f.fatherName) {
      // Labels are small and faint; the card prints the holder's name, then the father's name.
      const names = lines.map(asName).filter((n): n is string => !!n && n.includes(' ') && n !== f.name && n !== f.fatherName)
      if (!f.name) f.name = names.shift()
      if (!f.fatherName) f.fatherName = names.shift()
    }
  }

  if (kind === 'bank') {
    f.ifsc = findIfsc(all)
    f.accountHolder = after(lines, /account\s*holder|customer\s*name|\bname\b/i, asName)
    f.accountLast4 = after(lines, /a\/?c\s*no|account\s*(no|number)|acc\.?\s*no/i, last4Of) ?? last4Of(lines.find((l) => /\d{9,18}/.test(l)))
  }

  if (kind === 'uan') {
    const uanLine = lines.find((l) => /\bUAN\b/i.test(l) && /\d{12}/.test(l.replace(/\s/g, '')))
    f.uan = (uanLine ?? all).replace(/\s/g, '').match(/1\d{11}/)?.[0]
    f.name = after(lines, /^(member\s*)?name\b/i, asName) ?? after(lines, /\bname\b/i, asName)
    f.dob = findDate(lines.find((l) => /birth|DOB/i.test(l) && findDate(l)) ?? '')
    f.gender = findGender(all)
    f.aadhaarLast4 = after(lines, /aadhaa?r/i, last4Of)
    f.bankLast4 = after(lines, /bank\s*a\/?c|account\s*(no|number)/i, last4Of)
    f.bankIfsc = findIfsc(all)
  }

  return Object.fromEntries(Object.entries(f).filter(([, v]) => v)) as DocFields
}
