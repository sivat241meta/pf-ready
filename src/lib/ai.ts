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
import { FIX_EN, type FixStep, type Lang } from './fixplan'
import { assertNoPII } from './pii'
import { toIsoDate } from './validators'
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

/** JSON schema for Chrome's Prompt API responseConstraint — one per document type. */
export function extractSchema(kind: DocKind) {
  const keys = KIND_FIELDS[kind]
  return {
    type: 'object',
    properties: Object.fromEntries(keys.map((k) => [k, { type: 'string' }])),
    required: [...keys],
    additionalProperties: false,
  }
}

export const EXTRACT_PROMPT: Record<DocKind, string> = {
  aadhaar:
    'This image is an identity card. Read only what is printed in English. Return JSON. name: the holder name in English. dob: date of birth exactly as printed (DD/MM/YYYY). gender: M, F or T. idNumber: the 12-digit number, keep X characters if it is masked. Leave every other field as an empty string. Never guess a value you cannot read.',
  pan:
    'This image is a tax ID card. Read only what is printed in English. Return JSON. name: the holder name. fatherName: the father name. dob: date of birth as printed (DD/MM/YYYY). idNumber: the 10-character ID made of 5 letters, 4 digits, 1 letter. Leave every other field as an empty string. Never guess.',
  bank:
    'This image is a bank passbook page or cheque. Return JSON. accountHolder: the account holder name. ifsc: the 11-character IFSC code. accountLast4: only the last 4 digits of the account number. Leave every other field as an empty string. Never guess.',
  uan:
    'This image is a screenshot of a provident fund member profile page. Return JSON. name, dob (DD/MM/YYYY), gender (M, F or T), uan (12 digits), aadhaarLast4 (last 4 digits of the linked Aadhaar), bankLast4 (last 4 digits of the bank account), bankIfsc (IFSC code). Leave every other field as an empty string. Never guess.',
}

export interface Models {
  extract: Record<DocKind, GenerativeModel>
  summary: GenerativeModel
  translate: GenerativeModel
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
  return { extract, summary, translate }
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
  for (const k of KIND_FIELDS[kind]) {
    const v = s(k)
    if (v === undefined) continue
    if (k === 'dob') f.dob = toIsoDate(v)
    else if (k === 'gender') f.gender = normGender(v)
    else if (k === 'accountLast4' || k === 'aadhaarLast4' || k === 'bankLast4') f[k] = v.replace(/\D/g, '').slice(-4) || undefined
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

export function buildSummaryPrompt(codes: IssueCode[], ready: boolean): string {
  return [
    'You help an Indian provident fund member before they file a withdrawal claim.',
    ready
      ? 'No blocking problems were found.'
      : 'These problems were found by fixed rules (codes): ' + codes.join(', ') + '.',
    'Write 2 short, calm sentences in plain English telling them what this means and what to do first.',
    'Do not invent rules. Do not mention any names, numbers or dates.',
  ].join(' ')
}

export async function summarize(models: Models | null, codes: IssueCode[], ready: boolean): Promise<{ text: string; source: Source }> {
  const fallback = ready
    ? 'Your documents agree with each other. You are ready to file your claim.'
    : `Fix ${codes.length === 1 ? 'this issue' : 'these issues'} before you file, starting from the top. Each one is a common reason PF claims are returned.`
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
  const target = lang === 'ta' ? 'Tamil' : 'Hindi'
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
    logStep({ step: `Fix plan in ${lang === 'ta' ? 'Tamil' : 'Hindi'}`, source, ms, sentToCloud: 0, payload: codes.join(',') })
    const byCode = new Map((parsed.steps ?? []).map((s) => [s.code, s]))
    return { steps: codes.map((c) => byCode.get(c) ?? FIX_EN[c]), source }
  } catch (e) {
    console.warn('[pf-ready] translation failed', e)
    logStep({ step: `Fix plan in ${lang === 'ta' ? 'Tamil' : 'Hindi'}`, source: 'code', ms: 0, sentToCloud: 0, note: 'Cloud unavailable — showing English' })
    return null
  }
}

/** Load the on-device model before the first document (first load can take ~20 s). */
let warm: Promise<void> | null = null
export function warmUpDevice(models: Models | null, onProgress?: (p: number) => void): Promise<void> {
  if (!models) return Promise.resolve()
  warm ??= models.extract.aadhaar.initializeDeviceModel(onProgress).catch((e) => {
    warm = null
    console.warn('[pf-ready] device warm-up failed', e)
  })
  return warm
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
