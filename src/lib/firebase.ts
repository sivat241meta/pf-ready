import { initializeApp, type FirebaseApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import { getAI, GoogleAIBackend, type AI } from 'firebase/ai'
import { getAuth, signInAnonymously } from 'firebase/auth'
import { addDoc, collection, getFirestore, serverTimestamp } from 'firebase/firestore'
import { fetchAndActivate, getRemoteConfig, getValue } from 'firebase/remote-config'
import type { IssueCode } from './types'

const env = import.meta.env

export const firebaseConfig = {
  apiKey: env.VITE_FB_API_KEY as string | undefined,
  authDomain: env.VITE_FB_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FB_PROJECT_ID as string | undefined,
  storageBucket: env.VITE_FB_STORAGE_BUCKET as string | undefined,
  messagingSenderId: env.VITE_FB_MESSAGING_SENDER_ID as string | undefined,
  appId: env.VITE_FB_APP_ID as string | undefined,
}

export interface FirebaseHandles {
  app: FirebaseApp
  ai: AI
  rulesVersion: string
  cloudModel: string
}

let handles: FirebaseHandles | null = null
let pending: Promise<FirebaseHandles | null> | null = null

/** Returns null when no Firebase config is present (pure local mode: manual entry + built-in English). */
export function initFirebase(): Promise<FirebaseHandles | null> {
  pending ??= doInit()
  return pending
}

async function doInit(): Promise<FirebaseHandles | null> {
  if (handles) return handles
  if (!firebaseConfig.apiKey || !firebaseConfig.appId) return null
  const app = initializeApp(firebaseConfig)

  // App Check is required by Firebase AI Logic. On localhost we use a debug token.
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    ;(self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN: string | boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN =
      (env.VITE_APPCHECK_DEBUG_TOKEN as string | undefined) || true
  }
  const siteKey = env.VITE_RECAPTCHA_ENTERPRISE_KEY as string | undefined
  if (siteKey) {
    initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(siteKey), isTokenAutoRefreshEnabled: true })
  }

  const ai = getAI(app, { backend: new GoogleAIBackend() })

  // Anonymous auth: no sign-in for users; lets Firestore rules allow only signed-in writes.
  getAuth(app)
  signInAnonymously(getAuth(app)).catch((e) => console.warn('[pf-ready] anonymous auth failed', e))

  // Remote Config: rule-table version + language list, changeable without redeploy.
  let rulesVersion = '2026-11-30'
  let cloudModel = 'gemini-3.5-flash-lite'
  try {
    const rc = getRemoteConfig(app)
    rc.settings.minimumFetchIntervalMillis = 60 * 60 * 1000
    rc.defaultConfig = { rules_version: rulesVersion, cloud_model: cloudModel }
    await fetchAndActivate(rc)
    rulesVersion = getValue(rc, 'rules_version').asString() || rulesVersion
    cloudModel = getValue(rc, 'cloud_model').asString() || cloudModel
  } catch (e) {
    console.warn('[pf-ready] remote config unavailable, using defaults', e)
  }

  handles = { app, ai, rulesVersion, cloudModel }
  return handles
}

/** Anonymous usage count. Issue codes and step counts only — never personal data. */
export async function logCheck(e: {
  issues: IssueCode[]
  onDeviceSteps: number
  cloudSteps: number
  manualSteps: number
  durationMs: number
}): Promise<void> {
  if (!handles) return
  try {
    await addDoc(collection(getFirestore(handles.app), 'checks'), {
      ...e,
      piiFieldsToCloud: 0,
      at: serverTimestamp(),
    })
  } catch (err) {
    console.warn('[pf-ready] usage log skipped', err)
  }
}
