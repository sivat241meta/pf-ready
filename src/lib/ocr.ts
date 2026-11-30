import type { Worker } from 'tesseract.js'
import { DOC_LABEL } from './ai'
import { parseOcr } from './ocrParse'
import { logStep } from './receipt'
import type { DocFields, DocKind, Source } from './types'

/**
 * On-device text scanner for browsers without Gemini Nano (iPhone, Android, Safari, Firefox).
 * Tesseract.js runs as WebAssembly in a worker; its files are served from this site (/tesseract/)
 * and cached for offline use. The photo is read in the browser and never uploaded.
 */
let worker: Promise<Worker> | null = null

function getWorker(): Promise<Worker> {
  worker ??= (async () => {
    const { createWorker } = await import('tesseract.js')
    const base = `${location.origin}/tesseract/`
    return createWorker('eng', 1, { workerPath: `${base}worker.min.js`, corePath: base, langPath: base, gzip: true, workerBlobURL: false })
  })().catch((e) => {
    worker = null
    throw e
  })
  return worker
}

/** Start loading the scanner early (about 6 MB once, then cached). */
export function warmUpScanner() {
  void getWorker().catch(() => undefined)
}

/** Grayscale, stretch contrast and scale so the text is about the size the scanner likes. */
async function prepare(blob: Blob): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(blob)
  const s = Math.min(2, 2000 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * s)
  c.height = Math.round(bmp.height * s)
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(bmp, 0, 0, c.width, c.height)
  const img = ctx.getImageData(0, 0, c.width, c.height)
  const d = img.data
  let lo = 255
  let hi = 0
  for (let i = 0; i < d.length; i += 4) {
    const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
    d[i] = g
    if (g < lo) lo = g
    if (g > hi) hi = g
  }
  const span = Math.max(1, hi - lo)
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = ((d[i] - lo) * 255) / span
  ctx.putImageData(img, 0, 0)
  return c
}

export async function scanDoc(kind: DocKind, blob: Blob): Promise<{ fields: DocFields; source: Source; ms: number }> {
  const t0 = performance.now()
  try {
    const [w, canvas] = await Promise.all([getWorker(), prepare(blob)])
    const { data } = await w.recognize(canvas)
    const fields = parseOcr(kind, data.text)
    const ms = Math.round(performance.now() - t0)
    logStep({ step: `Read ${DOC_LABEL[kind]} (text scanner)`, source: 'on_device', ms, sentToCloud: 0, note: 'Read on this device by a text scanner: this browser has no Gemini Nano' })
    return { fields, source: 'on_device', ms }
  } catch (e) {
    const ms = Math.round(performance.now() - t0)
    console.warn('[pf-ready] text scanner failed', e)
    logStep({ step: `Read ${DOC_LABEL[kind]}`, source: 'manual', ms, sentToCloud: 0, note: 'Could not read the photo: type the fields' })
    return { fields: {}, source: 'manual', ms }
  }
}
