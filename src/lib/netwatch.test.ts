import { describe, expect, it } from 'vitest'
import { isNetworkUrl, needlesFrom, scanNet, type NetRecord } from './netwatch'
import { PERSONAS } from './samples'
import type { DocEntry, DocKind } from './types'

const arun = PERSONAS[1]
const docs = Object.fromEntries(
  (Object.keys(arun.fields) as DocKind[]).map((k) => [k, { kind: k, fields: arun.fields[k], source: 'on_device', ms: 0 } satisfies DocEntry]),
) as Record<DocKind, DocEntry>

const rec = (text: string, host = 'firebasevertexai.googleapis.com'): NetRecord => ({ id: 1, at: 0, host, method: 'POST', text, bytes: text.length })

describe('network proof', () => {
  it('builds needles for name, Aadhaar, PAN, date of birth, IFSC and UAN', () => {
    const n = needlesFrom(docs)
    const labels = n.map((x) => x.label)
    expect(labels).toEqual(['Your name', 'Aadhaar number', 'PAN', 'Date of birth', 'IFSC', 'UAN'])
    expect(n.find((x) => x.label === 'Aadhaar number')!.values).toContain('491837265040')
    expect(n.find((x) => x.label === 'Date of birth')!.values).toEqual(expect.arrayContaining(['1990-03-12', '12-03-1990', '1990-12-03', '03-12-1990']))
    // Short name words (4 letters) are skipped to avoid matching random tokens.
    expect(n.find((x) => x.label === 'Your name')!.values).not.toContain('ARUN')
  })

  it('finds nothing in an issue-codes-only cloud request', () => {
    const body = JSON.stringify({ contents: [{ parts: [{ text: 'Write two sentences for: DOB_DAY_MONTH_SWAP. Fix the swapped day and month in your date of birth.' }] }] })
    const r = scanNet([rec(body)], needlesFrom(docs))
    expect(r.totalFound).toBe(0)
    expect(r.requests).toBe(1)
  })

  it('catches a leaked name, Aadhaar or date, including URL-encoded', () => {
    const r = scanNet(
      [rec('{"text":"Arun Prakash"}'), rec('https://x.example/?q=4918%203726%205040', 'x.example'), rec('dob=12/03/1990')],
      needlesFrom(docs),
    )
    expect(r.results.find((x) => x.label === 'Your name')!.found).toBe(1)
    expect(r.results.find((x) => x.label === 'Aadhaar number')!.found).toBe(1)
    expect(r.results.find((x) => x.label === 'Date of birth')!.found).toBe(1)
    expect(r.totalFound).toBe(3)
  })

  it('does not flag a random auth token', () => {
    const token = 'eyJhbGciOiJSUzI1NiIsImtpZCI6IjFmODhiODE0MjljYzQ1MWEzMzVjMmY1Y2RiM2RmYjM0ZWIzYmJjN2YiLCJ0eXAiOiJKV1QifQ.eyJwcm92aWRlcl9pZCI6ImFub255bW91cyJ9'
    expect(scanNet([rec(`Authorization: Bearer ${token}`)], needlesFrom(docs)).totalFound).toBe(0)
  })

  it('ignores data: and blob: URLs, which never reach the network', () => {
    expect(isNetworkUrl('data:image/jpeg;base64,AAAA')).toBe(false)
    expect(isNetworkUrl('blob:http://localhost/123')).toBe(false)
    expect(isNetworkUrl('https://firebasevertexai.googleapis.com/v1beta/x')).toBe(true)
    expect(isNetworkUrl('/specimens/B-pan.png')).toBe(true)
  })
})
