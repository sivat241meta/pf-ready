import type { Lang } from './fixplan'

/** Locale used to read the fix plan aloud with the browser's own (on-device) speech. */
export const SPEECH_LOCALE: Record<Lang, string> = {
  en: 'en-IN',
  ta: 'ta-IN',
  hi: 'hi-IN',
  te: 'te-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  mr: 'mr-IN',
  bn: 'bn-IN',
}

export interface VoiceLike {
  lang: string
  name: string
  localService?: boolean
  default?: boolean
}

const norm = (l: string) => l.replace(/_/g, '-').toLowerCase()

/**
 * The best voice for a plan language: the exact locale first (ta-IN), then any voice of the same
 * language (ta-LK), preferring voices that run on the device. Never a voice of another language:
 * Tamil text read by an English voice would be noise.
 */
export function pickVoice<V extends VoiceLike>(voices: readonly V[], lang: Lang): V | undefined {
  const want = norm(SPEECH_LOCALE[lang])
  const base = want.split('-')[0]
  const rank = (v: V) => (norm(v.lang) === want ? 0 : 2) + (v.localService === false ? 1 : 0)
  return voices
    .filter((v) => norm(v.lang) === want || norm(v.lang).split('-')[0] === base)
    .sort((a, b) => rank(a) - rank(b))[0]
}

/** What is read for one step: number, title, then the explanation. */
export function stepSpeech(i: number, title: string, body: string): string {
  return `${i + 1}. ${title.trim().replace(/[.:]$/, '')}. ${body.trim()}`
}
