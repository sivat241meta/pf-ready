import {
  getGenerativeModel,
  InferenceMode,
  Schema,
  type AI,
  type GenerativeModel,
  type InferenceSource,
  type Part,
} from 'firebase/ai'
import type { DocFields, DocKind, Gender, IssueCode, Source } from './types'
import { FIX_EN, LANG_NAME, type FixStep, type Lang } from './fixplan'
import { RULE_TEXT } from './rules'
import { buildLetterPrompt } from './letter'
import { assertNoPII } from './pii'
import { isValidAadhaar, toIsoDate } from './validators'
import { logStep } from './receipt'

export const CLOUD_MODEL = 'gemini-3.5-flash-lite'

// ---------- Extraction (ON DEVICE ONLY — documents never go to the cloud)

export const DOC_LABEL: Record<DocKind, string> = { aadhaar: 'Aadhaar', pan: 'PAN', bank: 'bank passbook', uan: 'UAN profile' }

export const KIND_FIELDS: Record<DocKind, (keyof DocFields)[]> = {
  aadhaar: ['name', 'dob', 'gender', 'idNumber'],
  pan: ['name', 'fatherName', 'dob', 'idNumber'],
  bank: ['accountHolder', 'ifsc', 'accountLast4'],
  uan: ['name', 'dob', 'gender', 'uan', 'aadhaarLast4', 'bankLast4', 'bankIfsc'],
}

/**
 * Field formats enforced by Chrome's constrained decoding (`responseConstraint`) for numbers
 * that appear once and have a fixed shape. Empty string = "not readable", so the model never has to guess.
 * Dates are NOT forced (old cards print only the year). For Aadhaar the model lists every number
 * printed as three groups of four digits and code picks the right one (see pickAadhaar): asking the
 * model for "the ID number" directly made it return the 16-digit VID. AI reads, code decides.
 */
// Names in English letters only: cards often print the name in Hindi, Marathi or Tamil too, and we compare English.
const LATIN_NAME = { type: 'string', pattern: "^([A-Za-z][A-Za-z .'-]{0,60})?$" }
const FIELD_SCHEMA: Partial<Record<string, Record<string, unknown>>> = {
  name: LATIN_NAME,
  fatherName: LATIN_NAME,
  accountHolder: LATIN_NAME,
  gender: { type: 'string', enum: ['M', 'F', 'T', ''] },
  ifsc: { type: 'string', pattern: '^([A-Z]{4}0[A-Z0-9]{6})?$' },
  bankIfsc: { type: 'string', pattern: '^([A-Z]{4}0[A-Z0-9]{6})?$' },
  accountLast4: { type: 'string', pattern: '^([0-9]{4})?$' },
  aadhaarLast4: { type: 'string', pattern: '^([0-9]{4})?$' },
  bankLast4: { type: 'string', pattern: '^([0-9]{4})?$' },
  uan: { type: 'string', pattern: '^([0-9]{12})?$' },
  // Every number printed as three groups of four digits. The pattern rules out the 16-digit VID;
  // code then picks the Aadhaar (checksum + how often it is printed).
  groups: { type: 'array', items: { type: 'string', pattern: '^[0-9X]{4} [0-9X]{4} [0-9]{4}$' } },
}
const ID_SCHEMA: Partial<Record<DocKind, Record<string, unknown>>> = {
  pan: { type: 'string', pattern: '^([A-Z]{5}[0-9]{4}[A-Z])?$' },
}
const SCHEMA_KEYS: Record<DocKind, string[]> = {
  aadhaar: ['name', 'dob', 'gender', 'groups'],
  pan: KIND_FIELDS.pan,
  bank: KIND_FIELDS.bank,
  uan: KIND_FIELDS.uan,
}

/** JSON schema for Chrome's Prompt API responseConstraint — one per document type. */
export function extractSchema(kind: DocKind) {
  const keys = SCHEMA_KEYS[kind]
  return {
    type: 'object',
    properties: Object.fromEntries(keys.map((k) => [k, (k === 'idNumber' ? ID_SCHEMA[kind] : FIELD_SCHEMA[k]) ?? { type: 'string' }])),
    required: [...keys],
    additionalProperties: false,
  }
}

/**
 * Pick the 12-digit Aadhaar number from the lines the model copied. Skips lines labelled VID,
 * enrolment, PIN or phone, and any 12 digits that are part of a longer number (a 16-digit VID).
 * Prefers a number that passes the Verhoeff checksum, then a masked one, then the most repeated.
 * A number that fails the checksum is still returned, so the user sees it and the rules flag it.
 */
export function pickAadhaar(lines: unknown, direct?: unknown): string | undefined {
  const all = [...(Array.isArray(lines) ? lines : []), ...(typeof direct === 'string' ? [direct] : [])].filter((x): x is string => typeof x === 'string')
  if (!all.length) return undefined
  // Digits of every VID-like number (16 digits) seen anywhere: an "Aadhaar" inside one is really the VID.
  const vids = all.flatMap((l) => [...l.replace(/[ -]/g, '').matchAll(/\d{16}/g)].map((m) => m[0]))
  const seen = new Map<string, number>()
  const re = /(?<![0-9X][ -]?)([0-9X]{4})[ -]?([0-9X]{4})[ -]?([0-9]{4})(?![ -]?[0-9])/g
  for (const raw of all) {
    const line = raw.toUpperCase()
    if (/\bVID\b|VIRTUAL|ENROL|\bPIN\b|PINCODE|MOBILE|PHONE|\bTEL\b/.test(line)) continue
    for (const m of line.matchAll(re)) {
      const v = `${m[1]} ${m[2]} ${m[3]}`
      if (vids.some((d) => d.includes(v.replace(/ /g, '')))) continue
      seen.set(v, (seen.get(v) ?? 0) + 1)
    }
  }
  const score = (v: string, n: number) => (isValidAadhaar(v) ? 100 : v.includes('X') ? 50 : 0) + n
  return [...seen.entries()].sort((a, b) => score(b[0], b[1]) - score(a[0], a[1]))[0]?.[0]
}

export const EXTRACT_PROMPT: Record<DocKind, string> = {
  aadhaar:
    'This image is an Indian identity card (it may show the front and back, and other languages). Return JSON. name: the holder name in English letters. dob: date of birth as printed (DD/MM/YYYY). gender: M, F or T. groups: every number printed on the card as exactly three groups of four digits separated by spaces, copied exactly; do not include numbers made of four groups. Use an empty string for anything you cannot read. Never guess.',
  pan:
    'This image is a tax ID card. Read only what is printed in English. Return JSON. name: the holder name. fatherName: the father name. dob: date of birth as printed (DD/MM/YYYY). idNumber: the 10-character ID made of 5 letters, 4 digits, 1 letter. Leave every other field as an empty string. Never guess.',
  bank:
    'This image is a bank passbook page or cheque. Return JSON. accountHolder: the account holder name. ifsc: the 11-character IFSC code (4 letters, a zero, then 6 letters or digits). accountLast4: only the last 4 digits of the account number, not of the customer ID or CIF number. Use an empty string for anything you cannot read. Never guess.',
  uan:
    'This image is a screenshot of a provident fund member profile or KYC page. Return JSON. name, dob (DD/MM/YYYY), gender (M, F or T), uan (the 12-digit UAN), aadhaarLast4 (the last 4 digits of the linked Aadhaar number as printed; the other digits are usually hidden with X), bankLast4 (the last 4 digits of the bank account number as printed), bankIfsc (the IFSC code as printed). Use an empty string for anything you cannot read. Never guess.',
}

export interface Models {
  extract: Record<DocKind, GenerativeModel>
  summary: GenerativeModel
  translate: GenerativeModel
  /** Cloud writes the request to the employer with placeholders; the device fills them. */
  letter: GenerativeModel
}

export function createModels(ai: AI, cloudModel: string = CLOUD_MODEL): Models {
  const extract = Object.fromEntries(
    (Object.keys(KIND_FIELDS) as DocKind[]).map((kind) => [
      kind,
      getGenerativeModel(ai, {
        mode: InferenceMode.ONLY_ON_DEVICE,
        onDeviceParams: {
          createOptions: {
            expectedInputs: [{ type: 'image' }, { type: 'text', languages: ['en'] }],
            expectedOutputs: [{ type: 'text', languages: ['en'] }],
          },
          promptOptions: { responseConstraint: extractSchema(kind) },
        },
      }),
    ]),
  ) as Record<DocKind, GenerativeModel>
  // English summary: on device when possible (works offline), cloud otherwise.
  const summary = getGenerativeModel(ai, {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: { model: cloudModel },
  })
  // Tamil / Hindi: Gemini Nano has no Tamil or Hindi, so this is cloud-only.
  const translate = getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_IN_CLOUD,
    inCloudParams: {
      model: cloudModel,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: Schema.object({
          properties: {
            steps: Schema.array({
              items: Schema.object({
                properties: {
                  code: Schema.string(),
                  title: Schema.string(),
                  body: Schema.string(),
                },
              }),
            }),
          },
        }),
      },
    },
  })
  // Request to the employer: cloud-only (it is a writing task), from issue codes only.
  const letter = getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_IN_CLOUD,
    inCloudParams: {
      model: cloudModel,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: Schema.object({ properties: { subject: Schema.string(), body: Schema.string() } }),
      },
    },
  })
  return { extract, summary, translate, letter }
}

function stripFences(s: string): string {
  return s.replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trim()
}

function normGender(g: string | undefined): Gender | undefined {
  const s = (g ?? '').trim().toUpperCase()
  if (s.startsWith('F')) return 'F'
  if (s.startsWith('M')) return 'M'
  if (s.startsWith('T')) return 'T'
  return undefined
}

/** Turn the model's JSON into clean fields. Unknown keys are dropped; empty strings become undefined. */
/** Digits a model produces when it fills a blank instead of reading (sequences, all zeros, repeated digits). */
export const PLACEHOLDER_LAST4 = new Set(['1234', '0000'])

export function parseFields(raw: string, kind: DocKind): DocFields {
  let o: Record<string, unknown> = {}
  try {
    o = JSON.parse(stripFences(raw))
  } catch {
    return {}
  }
  const s = (k: string) => {
    const v = o[k]
    return typeof v === 'string' && v.trim() ? v.trim() : undefined
  }
  const f: DocFields = {}
  if (kind === 'aadhaar') {
    // AI reads, code decides: the model copies every 4-4-4 number it sees; code picks the Aadhaar.
    const picked = pickAadhaar(o.groups, o.idNumber)
    if (picked) o.idNumber = picked
    else delete o.idNumber
  }
  for (const k of KIND_FIELDS[kind]) {
    const v = s(k)
    if (v === undefined) continue
    if (k === 'dob') f.dob = toIsoDate(v)
    else if (k === 'gender') f.gender = normGender(v)
    else if (k === 'accountLast4' || k === 'aadhaarLast4' || k === 'bankLast4') {
      const d = v.replace(/\D/g, '').slice(-4)
      // A real-document test showed the model copying example digits instead of reading the card:
      // treat placeholder-looking values as unread, so the worker types them and a check never relies on them.
      f[k] = d.length === 4 && !PLACEHOLDER_LAST4.has(d) ? d : undefined
    }
    else if (k === 'ifsc' || k === 'bankIfsc' || (k === 'idNumber' && kind === 'pan')) f[k] = v.toUpperCase().replace(/\s/g, '')
    else f[k] = v
  }
  return f
}

export function toSource(s: InferenceSource | undefined, fallback: Source): Source {
  return s === 'on_device' ? 'on_device' : s === 'in_cloud' ? 'in_cloud' : fallback
}

// The on-device model handles one prompt at a time; concurrent prompts destroy the session.
let deviceQueue: Promise<unknown> = Promise.resolve()

export function extractDoc(
  models: Models | null,
  kind: DocKind,
  image: { mimeType: string; base64: string },
): Promise<{ fields: DocFields; source: Source; ms: number }> {
  const run = deviceQueue.then(() => extractDocNow(models, kind, image))
  deviceQueue = run.catch(() => undefined)
  return run
}

async function extractDocNow(
  models: Models | null,
  kind: DocKind,
  image: { mimeType: string; base64: string },
): Promise<{ fields: DocFields; source: Source; ms: number }> {
  const t0 = performance.now()
  if (!models) return { fields: {}, source: 'manual', ms: 0 }
  try {
    const parts: Part[] = [
      { type: 'text', text: EXTRACT_PROMPT[kind] },
      { type: 'inlineData', inlineData: { mimeType: image.mimeType, data: image.base64 } },
    ]
    const res = await models.extract[kind].generateContent(parts)
    const ms = Math.round(performance.now() - t0)
    const source = toSource(res.response.inferenceSource, 'on_device')
    if (source !== 'on_device') throw new Error('Refusing non-device extraction')
    logStep({ step: `Read ${DOC_LABEL[kind]}`, source, ms, sentToCloud: 0 })
    return { fields: parseFields(res.response.text(), kind), source, ms }
  } catch (e) {
    const ms = Math.round(performance.now() - t0)
    logStep({ step: `Read ${DOC_LABEL[kind]}`, source: 'manual', ms, sentToCloud: 0, note: 'On-device AI unavailable — type the fields' })
    console.warn('[pf-ready] extraction fell back to manual', e)
    return { fields: {}, source: 'manual', ms }
  }
}

// ---------- Explanations (cloud gets ISSUE CODES + our own static text only)

/**
 * Two-sentence summary. The model gets each problem in plain words and the first fix step
 * (our own static text), never a name, number or date, and strict rules so it stays concrete.
 */
export function buildSummaryPrompt(codes: IssueCode[], ready: boolean): string {
  if (codes.length === 0) {
    return [
      'You help an Indian provident fund member before they file a withdrawal claim.',
      'All their records match: name, date of birth, Aadhaar, PAN, bank account and exit date.',
      'Write exactly 2 short sentences, at most 30 words in total: say their records match, then say they can file the claim on the EPFO member portal now.',
      'Plain English. No greeting. Do not say "we" or "our". Do not mention any names, numbers or dates.',
    ].join(' ')
  }
  const first = FIX_EN[codes[0]]
  const problems = codes.map((c, i) => `${i + 1}) ${RULE_TEXT[c]}`).join('; ')
  return [
    'You help an Indian provident fund member before they file a withdrawal claim.',
    ready
      ? `No problem blocks the claim, but these are worth checking: ${problems}.`
      : `These problems would get the claim returned: ${problems}.`,
    `The first thing to fix is: "${first.title}", done at: ${first.where}, by: ${first.who}.`,
    'Write exactly 2 short sentences, at most 40 words in total.',
    ready
      ? 'Sentence 1: say no problem blocks the claim and name what is worth checking. Sentence 2: say what to check first and where.'
      : `Sentence 1: say ${codes.length === 1 ? 'this one problem' : `these ${codes.length} problems`} would get the claim returned and name the first one in plain words. Sentence 2: say the first fix and where to do it.`,
    'Plain, calm English for an ordinary worker. No greeting, no apology. Do not say "we", "our system" or "formatted". Do not invent rules. Do not mention any names, numbers or dates.',
  ].join(' ')
}

export async function summarize(models: Models | null, codes: IssueCode[], ready: boolean): Promise<{ text: string; source: Source }> {
  const fallback = codes.length === 0
    ? 'Your records match across all four documents. You can file your claim on the EPFO member portal.'
    : ready
      ? `Nothing blocks your claim, but check this first: ${FIX_EN[codes[0]].title.toLowerCase()}. It is done at ${FIX_EN[codes[0]].where}.`
      : `${codes.length === 1 ? 'One problem' : `${codes.length} problems`} would get this claim returned. Start with: ${FIX_EN[codes[0]].title.toLowerCase()}, at ${FIX_EN[codes[0]].where}.`
  if (!models) return { text: fallback, source: 'code' }
  const prompt = buildSummaryPrompt(codes, ready)
  assertNoPII(prompt)
  const t0 = performance.now()
  try {
    const res = await models.summary.generateContent(prompt)
    const source = toSource(res.response.inferenceSource, 'on_device')
    const ms = Math.round(performance.now() - t0)
    logStep({ step: 'Write summary', source, ms, sentToCloud: 0, payload: source === 'in_cloud' ? codes.join(',') : undefined })
    return { text: res.response.text().trim() || fallback, source }
  } catch (e) {
    console.warn('[pf-ready] summary fell back to built-in text', e)
    logStep({ step: 'Write summary', source: 'code', ms: 0, sentToCloud: 0, note: 'Built-in text (offline)' })
    return { text: fallback, source: 'code' }
  }
}

export function buildTranslatePrompt(steps: FixStep[], lang: Exclude<Lang, 'en'>): string {
  const target = LANG_NAME[lang]
  return [
    `Translate these provident fund fix steps into simple, friendly ${target} for an ordinary worker.`,
    'Keep each code unchanged. Keep portal menu names (like Manage, KYC, Modify Basic Details) in English inside the sentence.',
    'Return JSON {"steps":[{"code","title","body"}]}.',
    JSON.stringify(steps.map(({ code, title, body }) => ({ code, title, body }))),
  ].join('\n')
}

export async function translateSteps(
  models: Models | null,
  codes: IssueCode[],
  lang: Exclude<Lang, 'en'>,
): Promise<{ steps: Pick<FixStep, 'code' | 'title' | 'body'>[]; source: Source } | null> {
  if (!models || !navigator.onLine) return null
  const steps = codes.map((c) => FIX_EN[c])
  const prompt = buildTranslatePrompt(steps, lang)
  assertNoPII(prompt)
  const t0 = performance.now()
  try {
    const res = await models.translate.generateContent(prompt)
    const ms = Math.round(performance.now() - t0)
    const parsed = JSON.parse(stripFences(res.response.text())) as { steps?: { code: IssueCode; title: string; body: string }[] }
    const source = toSource(res.response.inferenceSource, 'in_cloud')
    logStep({ step: `Fix plan in ${LANG_NAME[lang]}`, source, ms, sentToCloud: 0, payload: codes.join(',') })
    const byCode = new Map((parsed.steps ?? []).map((s) => [s.code, s]))
    return { steps: codes.map((c) => byCode.get(c) ?? FIX_EN[c]), source }
  } catch (e) {
    console.warn('[pf-ready] translation failed', e)
    logStep({ step: `Fix plan in ${LANG_NAME[lang]}`, source: 'code', ms: 0, sentToCloud: 0, note: 'Cloud unavailable — showing English' })
    return null
  }
}

/**
 * Load the on-device model before the first document (first load can take ~15–20 s).
 * Step 1 downloads it if needed; step 2 loads it into memory with one tiny on-device prompt.
 * Runs once per page load. Nothing is sent to the cloud.
 */
let warm: Promise<void> | null = null
export function warmUpDevice(models: Models | null, onProgress?: (p: number) => void): Promise<void> {
  if (!models) return Promise.resolve()
  warm ??= models.extract.aadhaar
    .initializeDeviceModel(onProgress)
    .then(async () => {
      await loadIntoMemory()
    })
    .catch((e) => {
      warm = null
      console.warn('[pf-ready] device warm-up failed', e)
    })
  return warm ?? Promise.resolve()
}

const DEVICE_IO = {
  expectedInputs: [{ type: 'image' }, { type: 'text', languages: ['en'] }],
  expectedOutputs: [{ type: 'text', languages: ['en'] }],
}

type LMSession = { prompt: (p: string) => Promise<string>; destroy?: () => void }
type LMApi = { availability: (o?: object) => Promise<string>; create: (o?: object) => Promise<LMSession> }

/** One tiny prompt through Chrome's Prompt API so the first real document does not wait for the model to load. */
export function loadIntoMemory(lm: LMApi | undefined = (globalThis as unknown as { LanguageModel?: LMApi }).LanguageModel): Promise<boolean> {
  if (!lm) return Promise.resolve(false)
  // Queued like every on-device prompt: concurrent prompts destroy the session.
  const run = deviceQueue.then(async () => {
    if ((await lm.availability(DEVICE_IO)) !== 'available') return false
    const t0 = performance.now()
    const session = await lm.create(DEVICE_IO)
    try {
      await session.prompt('Reply with the single word OK.')
    } finally {
      session.destroy?.()
    }
    console.info(`[pf-ready] Gemini Nano loaded on this device in ${Math.round(performance.now() - t0)} ms`)
    return true
  })
  deviceQueue = run.catch(() => undefined)
  return run.catch(() => false)
}

// ---------- Device model status (Chrome Prompt API)

export type NanoStatus = 'available' | 'downloadable' | 'downloading' | 'unavailable' | 'unsupported'

export async function nanoStatus(): Promise<NanoStatus> {
  const LM = (globalThis as unknown as { LanguageModel?: { availability: (o?: object) => Promise<string> } }).LanguageModel
  if (!LM) return 'unsupported'
  try {
    const a = await LM.availability({
      expectedInputs: [{ type: 'image' }, { type: 'text', languages: ['en'] }],
      expectedOutputs: [{ type: 'text', languages: ['en'] }],
    })
    return (a as NanoStatus) ?? 'unavailable'
  } catch {
    return 'unavailable'
  }
}

/** Cloud writes the request with placeholders. The prompt carries issue codes and our own text only. */
export async function draftLetter(models: Models | null, codes: IssueCode[]): Promise<{ subject: string; body: string; source: Source; ms: number } | null> {
  if (!models || !navigator.onLine || codes.length === 0) return null
  const prompt = buildLetterPrompt(codes)
  assertNoPII(prompt)
  const t0 = performance.now()
  try {
    const res = await models.letter.generateContent(prompt)
    const ms = Math.round(performance.now() - t0)
    const parsed = JSON.parse(stripFences(res.response.text())) as { subject?: string; body?: string }
    const source = toSource(res.response.inferenceSource, 'in_cloud')
    logStep({ step: 'Write request to employer', source, ms, sentToCloud: 0, payload: codes.join(',') })
    if (!parsed.body) throw new Error('empty letter')
    return { subject: parsed.subject ?? 'Request to correct my EPFO records', body: parsed.body, source, ms }
  } catch (e) {
    console.warn('[pf-ready] letter failed', e)
    logStep({ step: 'Write request to employer', source: 'code', ms: 0, sentToCloud: 0, note: 'Cloud unavailable' })
    return null
  }
}
