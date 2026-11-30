import { describe, expect, it } from 'vitest'
import { pickVoice, stepSpeech } from './speech'

const v = (lang: string, name: string, localService = true) => ({ lang, name, localService })

describe('reading the fix plan aloud (on-device speech)', () => {
  it('picks the exact locale, then the same language, preferring on-device voices', () => {
    const voices = [v('en-US', 'Samantha'), v('ta-LK', 'Lanka'), v('ta-IN', 'Vani (online)', false), v('ta_IN', 'Vani')]
    expect(pickVoice(voices, 'ta')?.name).toBe('Vani')
    expect(pickVoice([v('ta-LK', 'Lanka'), v('en-IN', 'Rishi')], 'ta')?.name).toBe('Lanka')
    expect(pickVoice([v('en-US', 'Samantha'), v('en-IN', 'Rishi')], 'en')?.name).toBe('Rishi')
  })
  it('never falls back to a voice of another language', () => {
    expect(pickVoice([v('en-IN', 'Rishi'), v('hi-IN', 'Lekha')], 'ta')).toBeUndefined()
    expect(pickVoice([], 'hi')).toBeUndefined()
  })
  it('reads the step number, title and explanation', () => {
    expect(stepSpeech(0, 'Fix the swapped date:', 'Ask your employer.')).toBe('1. Fix the swapped date. Ask your employer.')
  })
})
