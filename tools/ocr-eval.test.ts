// @vitest-environment node
// Accuracy of the no-Nano path: the on-device text scanner + fixed parsing rules, on the 20 specimen photos.
import fs from 'node:fs'
// Run: npx vitest run tools/ocr-eval.test.ts
import { it } from 'vitest'
import { createWorker } from 'tesseract.js'
import { parseOcr } from '../src/lib/ocrParse'
import { PERSONAS } from '../src/lib/samples'
import type { DocKind } from '../src/lib/types'

const norm = (k: string, v: unknown) => {
  const s = String(v ?? '').toUpperCase().replace(/\s+/g, ' ').trim()
  return k === 'idNumber' ? s.replace(/X/g, '') .slice(-4) : s
}

it('ocr accuracy on specimens', { timeout: 600000 }, async () => {
  const w = await createWorker('eng', 1, { langPath: 'node_modules/@tesseract.js-data/eng/4.0.0_best_int', gzip: true, cachePath: '/tmp/pfr-tess' })
  let ok = 0, total = 0
  const misses: string[] = []
  const t0 = Date.now()
  for (const p of PERSONAS) {
    for (const kind of ['aadhaar', 'pan', 'bank', 'uan'] as DocKind[]) {
      const { data } = await w.recognize(`public/specimens/${p.id}-${kind}.jpg`)
      const got = parseOcr(kind, data.text) as Record<string, unknown>
      for (const [k, v] of Object.entries(p.fields[kind] ?? {})) {
        if (!v) continue
        total++
        if (norm(k, got[k]) === norm(k, v)) ok++
        else misses.push(`${p.id}-${kind}.${k}: want ${v} got ${got[k] ?? '—'}`)
      }
    }
  }
  fs.writeFileSync("/tmp/pfr-ocr-eval.txt", `OCR fields: ${ok}/${total} = ${((ok / total) * 100).toFixed(1)}%  in ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  fs.appendFileSync("/tmp/pfr-ocr-eval.txt", "\n" + misses.join('\n'))
  await w.terminate()
})
