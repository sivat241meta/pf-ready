import type { DocEntry, DocKind } from './types'

/**
 * Network proof. Records every request this page's code sends (fetch, XHR,
 * sendBeacon) and lets the app search those requests for the user's own
 * values. Nothing here is stored or sent anywhere: it lives in page memory.
 *
 * Limits, stated in the UI: requests made inside third-party iframes (the
 * reCAPTCHA check) are not visible to the page.
 */

export interface NetRecord {
  id: number
  at: number
  host: string
  method: string
  /** URL + body, as text, for searching. Binary bodies are decoded as Latin-1. */
  text: string
  /** Bytes sent: URL plus body. */
  bytes: number
}

const MAX_TEXT = 200_000
let records: NetRecord[] = []
let seq = 0
let installed = false
const subs = new Set<() => void>()

const enc = new TextEncoder()

function emit() {
  subs.forEach((f) => f())
}

export function subscribeNet(f: () => void): () => void {
  subs.add(f)
  return () => subs.delete(f)
}

export function getNet(): NetRecord[] {
  return records
}

if (import.meta.env?.DEV) (globalThis as unknown as { __pfrNet: () => unknown }).__pfrNet = () => records.map((r) => ({ host: r.host, method: r.method, bytes: r.bytes, head: r.text.slice(0, 80) }))

/** Start of a check: only count requests from now on. */
export function markNet(): void {
  records = []
  emit()
}

async function bodyText(body: unknown): Promise<{ text: string; bytes: number }> {
  if (body == null) return { text: '', bytes: 0 }
  if (typeof body === 'string') return { text: body, bytes: enc.encode(body).length }
  if (body instanceof URLSearchParams) {
    const s = body.toString()
    return { text: s, bytes: enc.encode(s).length }
  }
  if (body instanceof Blob) {
    const buf = new Uint8Array(await body.arrayBuffer())
    return { text: latin1(buf), bytes: buf.length }
  }
  if (body instanceof ArrayBuffer) return { text: latin1(new Uint8Array(body)), bytes: body.byteLength }
  if (ArrayBuffer.isView(body)) {
    const u = new Uint8Array(body.buffer, body.byteOffset, body.byteLength)
    return { text: latin1(u), bytes: u.length }
  }
  if (body instanceof FormData) {
    let text = ''
    let bytes = 0
    for (const [k, v] of body.entries()) {
      const part = typeof v === 'string' ? { text: v, bytes: enc.encode(v).length } : await bodyText(v)
      text += `${k}=${part.text}&`
      bytes += part.bytes + k.length + 2
    }
    return { text, bytes }
  }
  return { text: String(body), bytes: 0 }
}

function latin1(u: Uint8Array): string {
  let s = ''
  const n = Math.min(u.length, MAX_TEXT)
  for (let i = 0; i < n; i += 0x8000) s += String.fromCharCode(...u.subarray(i, Math.min(n, i + 0x8000)))
  return s
}

/** data:, blob: and similar URLs never touch the network (the SDK uses them to hand a photo to the on-device model). */
export function isNetworkUrl(url: string): boolean {
  try {
    const u = new URL(url, typeof location === 'undefined' ? 'http://localhost/' : location.href)
    return u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'ws:' || u.protocol === 'wss:'
  } catch {
    return true
  }
}

async function push(method: string, url: string, body: unknown) {
  if (!isNetworkUrl(url)) {
    if (import.meta.env?.DEV) console.debug('[pf-ready] local (non-network) fetch skipped:', url.slice(0, 40))
    return
  }
  let host = ''
  try {
    host = new URL(url, location.href).host
  } catch {
    host = 'unknown'
  }
  const b = await bodyText(body)
  const urlBytes = enc.encode(url).length
  records = [...records, { id: ++seq, at: Date.now(), host, method: method.toUpperCase(), text: (url + '\n' + b.text).slice(0, MAX_TEXT), bytes: urlBytes + b.bytes }]
  emit()
}

/** Wrap fetch, XHR and sendBeacon. Call once, before Firebase starts. */
export function installNetWatch(): void {
  if (installed || typeof window === 'undefined') return
  installed = true

  const origFetch = window.fetch.bind(window)
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    try {
      if (input instanceof Request) {
        const req = input.clone()
        req
          .text()
          .then((t) => push(init?.method ?? req.method, req.url, init?.body ?? t))
          .catch(() => push(req.method, req.url, init?.body))
      } else {
        push(init?.method ?? 'GET', String(input), init?.body)
      }
    } catch {
      /* never break the app */
    }
    return origFetch(input, init)
  }

  const open = XMLHttpRequest.prototype.open
  const send = XMLHttpRequest.prototype.send
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest & { __pfr?: [string, string] }, method: string, url: string | URL, ...rest: unknown[]) {
    this.__pfr = [method, String(url)]
    return (open as (...a: unknown[]) => void).call(this, method, url, ...rest)
  } as typeof XMLHttpRequest.prototype.open
  XMLHttpRequest.prototype.send = function (this: XMLHttpRequest & { __pfr?: [string, string] }, body?: Document | XMLHttpRequestBodyInit | null) {
    try {
      if (this.__pfr) push(this.__pfr[0], this.__pfr[1], body)
    } catch {
      /* ignore */
    }
    return send.call(this, body)
  }

  if (navigator.sendBeacon) {
    const beacon = navigator.sendBeacon.bind(navigator)
    navigator.sendBeacon = (url: string | URL, data?: BodyInit | null) => {
      try {
        push('POST', String(url), data)
      } catch {
        /* ignore */
      }
      return beacon(url, data)
    }
  }
}

// ------------------------------------------------------------------ searching

export interface Needle {
  label: string
  values: string[]
}

const DOC_ORDER: DocKind[] = ['aadhaar', 'pan', 'bank', 'uan']

/**
 * The user's own values, in the forms they could appear in a request.
 * Short values (gender, last-4 digits) are skipped: they would match random
 * tokens and prove nothing. Single name words need 6+ letters for the same reason.
 */
export function needlesFrom(docs: Partial<Record<DocKind, DocEntry>>): Needle[] {
  const names = new Set<string>()
  const ids = { aadhaar: new Set<string>(), pan: new Set<string>(), ifsc: new Set<string>(), uan: new Set<string>(), dob: new Set<string>() }
  for (const k of DOC_ORDER) {
    const f = docs[k]?.fields
    if (!f) continue
    for (const n of [f.name, f.accountHolder, f.fatherName]) {
      if (!n) continue
      const clean = n.toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim()
      if (clean.length >= 5) names.add(clean)
      for (const w of clean.split(' ')) if (w.length >= 6) names.add(w)
    }
    if (f.idNumber) {
      const digits = f.idNumber.replace(/\D/g, '')
      if (k === 'aadhaar' && digits.length === 12) {
        ids.aadhaar.add(digits)
        ids.aadhaar.add(`${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8)}`)
        ids.aadhaar.add(`${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8)}`)
      }
      if (k === 'pan' && /^[A-Z]{5}\d{4}[A-Z]$/i.test(f.idNumber.trim())) ids.pan.add(f.idNumber.trim().toUpperCase())
    }
    for (const i of [f.ifsc, f.bankIfsc]) if (i && i.trim().length === 11) ids.ifsc.add(i.trim().toUpperCase())
    if (f.uan && f.uan.replace(/\D/g, '').length >= 10) ids.uan.add(f.uan.replace(/\D/g, ''))
    if (f.dob && /^\d{4}-\d{2}-\d{2}$/.test(f.dob)) {
      const [y, m, d] = f.dob.split('-')
      ids.dob.add(f.dob)
      ids.dob.add(`${d}-${m}-${y}`)
      ids.dob.add(`${d}/${m}/${y}`)
      ids.dob.add(`${d}.${m}.${y}`)
    }
  }
  return [
    { label: 'Your name', values: [...names] },
    { label: 'Aadhaar number', values: [...ids.aadhaar] },
    { label: 'PAN', values: [...ids.pan] },
    { label: 'Date of birth', values: [...ids.dob] },
    { label: 'IFSC', values: [...ids.ifsc] },
    { label: 'UAN', values: [...ids.uan] },
  ].filter((n) => n.values.length > 0)
}

export interface NetReport {
  requests: number
  bytesOut: number
  largest: number
  hosts: { host: string; requests: number; bytes: number }[]
  results: { label: string; found: number; hosts: string[] }[]
  totalFound: number
}

/** Search every recorded request for every needle. Case-insensitive; also checks URL-encoded forms. */
export function scanNet(list: NetRecord[], needles: Needle[]): NetReport {
  const hay = list.map((r) => {
    const up = r.text.toUpperCase()
    let decoded = up
    try {
      decoded = decodeURIComponent(r.text.replace(/\+/g, ' ')).toUpperCase()
    } catch {
      /* keep raw */
    }
    return { r, up, decoded }
  })
  const results = needles.map((n) => {
    const hit = new Set<string>()
    let found = 0
    for (const h of hay) {
      for (const v of n.values) {
        const V = v.toUpperCase()
        if (h.up.includes(V) || h.decoded.includes(V)) {
          found++
          hit.add(h.r.host)
          break
        }
      }
    }
    return { label: n.label, found, hosts: [...hit] }
  })
  const byHost = new Map<string, { requests: number; bytes: number }>()
  for (const r of list) {
    const e = byHost.get(r.host) ?? { requests: 0, bytes: 0 }
    e.requests++
    e.bytes += r.bytes
    byHost.set(r.host, e)
  }
  return {
    requests: list.length,
    bytesOut: list.reduce((a, r) => a + r.bytes, 0),
    largest: list.reduce((a, r) => Math.max(a, r.bytes), 0),
    hosts: [...byHost.entries()].map(([host, v]) => ({ host, ...v })).sort((a, b) => b.bytes - a.bytes),
    results,
    totalFound: results.reduce((a, r) => a + r.found, 0),
  }
}

export function kb(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}
