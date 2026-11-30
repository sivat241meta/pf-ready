import { describe, expect, it } from 'vitest'
import { ALL_KEYS, dictKeys, plural, SAME_IN_ALL, translate } from './i18n'
import { PLAIN, PLAIN_HI, PLAIN_TA, plainFor } from './explain'

describe('interface language (fixed text, no cloud)', () => {
  it('every English key has a Tamil and a Hindi translation, except brand terms', () => {
    for (const lang of ['ta', 'hi'] as const) {
      const have = new Set(dictKeys(lang))
      const missing = ALL_KEYS.filter((k) => !have.has(k) && !SAME_IN_ALL.includes(k))
      expect(missing, `${lang} missing`).toEqual([])
    }
  })
  it('keeps every {placeholder} of the English text', () => {
    for (const lang of ['ta', 'hi'] as const) {
      for (const k of ALL_KEYS) {
        const want = (translate('en', k).match(/\{\w+\}/g) ?? []).sort()
        const got = (translate(lang, k).match(/\{\w+\}/g) ?? []).sort()
        expect(got, `${lang} ${k}`).toEqual(want)
      }
    }
  })
  it('fills placeholders and picks plural forms', () => {
    expect(translate('en', plural(1, 'v.block'), { n: 1 })).toBe('1 problem would get this claim returned.')
    expect(translate('en', plural(3, 'v.block'), { n: 3 })).toBe('3 problems would get this claim returned.')
    expect(translate('ta', 'need.added', { done: 2, total: 4 })).toBe('4-இல் 2 சேர்க்கப்பட்டது')
  })
  it('falls back to English for a key a language does not have', () => {
    expect(translate('ta', 'f.pan')).toBe('PAN')
  })
  it('a plain sentence exists for every problem in all three languages', () => {
    for (const code of Object.keys(PLAIN) as (keyof typeof PLAIN)[]) {
      expect(PLAIN_TA[code]).toBeTruthy()
      expect(PLAIN_HI[code]).toBeTruthy()
      expect(plainFor('hi', code)).toBe(PLAIN_HI[code])
    }
  })
})

describe('Gemini Nano warm-up', () => {
  it('runs one tiny prompt on the device when the model is available, and nothing otherwise', async () => {
    const { loadIntoMemory } = await import('./ai')
    const calls: string[] = []
    const lm = {
      availability: async () => 'available',
      create: async () => ({ prompt: async (p: string) => (calls.push(p), 'OK'), destroy: () => calls.push('destroy') }),
    }
    expect(await loadIntoMemory(lm)).toBe(true)
    expect(calls).toEqual(['Reply with the single word OK.', 'destroy'])
    const missing = { availability: async () => 'unavailable', create: async () => { throw new Error('must not create') } }
    expect(await loadIntoMemory(missing)).toBe(false)
    expect(await loadIntoMemory(undefined)).toBe(false)
  })
})
