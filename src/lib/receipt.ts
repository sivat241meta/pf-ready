import type { Source } from './types'

export interface ReceiptStep {
  id: number
  at: number
  step: string
  source: Source
  ms: number
  /** Personal fields that left the device. Always 0 by design. */
  sentToCloud: 0
  /** Exactly what went to the cloud, when something did (issue codes only). */
  payload?: string
  note?: string
}

let steps: ReceiptStep[] = []
let id = 0
const subs = new Set<() => void>()

export function logStep(s: Omit<ReceiptStep, 'id' | 'at'>): void {
  steps = [...steps, { ...s, id: ++id, at: Date.now() }]
  subs.forEach((f) => f())
}

export function resetReceipt(): void {
  steps = []
  subs.forEach((f) => f())
}

export function getSteps(): ReceiptStep[] {
  return steps
}

export function subscribe(f: () => void): () => void {
  subs.add(f)
  return () => subs.delete(f)
}

export function counts(list: ReceiptStep[] = steps) {
  return {
    onDevice: list.filter((s) => s.source === 'on_device').length,
    cloud: list.filter((s) => s.source === 'in_cloud').length,
    code: list.filter((s) => s.source === 'code').length,
    manual: list.filter((s) => s.source === 'manual').length,
    personalFieldsToCloud: 0 as const,
  }
}
