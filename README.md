# PF Ready: check your PF claim before EPFO rejects it

**Live app:** https://pf-ready.web.app · **Demo video (2:22):** https://youtu.be/MMoG0QdCvs0 · **Built for:** #BuildHybridAI 2026 (Web / Chrome) · **Licence:** Apache-2.0

[![PF Ready demo video](https://img.youtube.com/vi/MMoG0QdCvs0/maxresdefault.jpg)](https://youtu.be/MMoG0QdCvs0)

About **1 in 5 provident fund claims in India are still rejected**: about 1.74 crore of 7.96 crore claims in 2024-25 ([Business Today, Jul 2026](https://www.businesstoday.in/personal-finance/news/story/epfos-instant-pf-withdrawal-promise-has-a-catch-one-in-five-claims-still-gets-rejected-541466-2026-07-07)). Most rejections are tiny mismatches between your Aadhaar, PAN, bank and EPFO records, such as:

- a date with the day and month swapped
- an initial written differently
- a bank account in a slightly different name

EPFO tells you only *after* the claim fails, and fixing it then takes weeks.

PF Ready finds those mismatches in about 30 seconds, **before** you file. It does this without your documents ever leaving your device: Gemini Nano reads them on a laptop, a text scanner on a phone.

## At a glance, for the judges
| Criterion | Evidence in PF Ready |
|---|---|
| **Technological implementation** | **Firebase AI Logic hybrid inference in all three modes, each for a reason**: `ONLY_ON_DEVICE` (Gemini Nano reads Aadhaar/PAN/passbook/UAN photos with a JSON schema; can never fall back to the cloud), `PREFER_ON_DEVICE` (summary), `ONLY_IN_CLOUD` (fix plan in 7 Indian languages and a request letter, from issue codes only). `inferenceSource` is logged and shown. App Check (reCAPTCHA Enterprise), Remote Config, anonymous Auth, Firestore rules that reject personal data, Hosting. Offline PWA. 72 tests (`npm test`). Measured accuracy: 98.9% of fields on device. |
| **Design** | A complete product: photo or camera → fields read on device with live "Matches / Differs" checks and one-tap misread fixes → plain-language result → ordered fix plan → request letter → privacy receipt. Screens in **English, Tamil and Hindi**; the plan in 8 languages with a **Listen** button; phones (text scanner on device), offline, and a help-desk mode. |
| **Potential impact** | **About 1.74 crore PF claims were rejected in 2024-25** (about 1 in 5; Business Today, citing EPFO's annual report). The reasons it lists (name spelled differently across Aadhaar, PAN and EPFO, date of birth mismatch, unverified bank, exit date not marked) are exactly what PF Ready checks. **Tested on the builder's own real documents:** it caught a real name difference between PAN, the bank account and EPFO, the most common rejection reason, and the 4 photos never left the laptop (0 personal values in 4 requests). |
| **Quality of the idea** | The most private step is forced on device and the cloud gets only issue codes, **proven by a live network check** on every result. "AI reads, code decides" (the model never decides a claim). "Cloud writes, device fills" (Gemini writes the letter with blanks; the device fills them). |

## How it works: one SDK, two places to think

| Step | Where it runs | Why there |
|---|---|---|
| Read the photos of Aadhaar, PAN, bank passbook and UAN profile into JSON | **Gemini Nano, on device** (`InferenceMode.ONLY_ON_DEVICE` + `responseConstraint` JSON schema) | These are the most sensitive documents an Indian worker owns. They never go to a server. Where a browser has no Gemini Nano (iPhone, Android, Safari, Firefox), a **text scanner runs on the device instead** (Tesseract.js as WebAssembly, served from this site), and fixed rules in `src/lib/ocrParse.ts` pick out the fields. It **never** falls back to the cloud. |
| Compare every field across documents | **Plain TypeScript rules** (`src/lib/rules.ts`) | A claim decision must be exact and explainable. Verhoeff checksum, PAN and IFSC formats, name and date matching: the AI never decides. |
| Write a short summary of what to do first | **Gemini, on device first** (`PREFER_ON_DEVICE`), cloud if needed | Works offline. Input is only issue codes such as `DOB_DAY_MONTH_SWAP`. |
| Write the fix plan in **Tamil, Hindi, Telugu, Kannada, Malayalam, Marathi or Bengali** | **Gemini in the cloud** (`ONLY_IN_CLOUD`, JSON schema) | Gemini Nano on the web has no Indian languages. The cloud gets **only issue codes plus our own English template text**, never a name, number or date. |
| Write the **request to the employer** ("please correct my EPFO record") | **Gemini in the cloud** writes it (`ONLY_IN_CLOUD`), then **this device fills it** | Cloud writes, device fills: the prompt carries only issue codes and asks for placeholders such as `{{FULL_NAME}}` and `{{UAN}}`. The app fills them on the device (`src/lib/letter.ts`), so the cloud never sees the values. |

Every step is logged in a **privacy receipt** in the app:
- where each step ran (on device, code or cloud) and how long it took
- the exact JSON the cloud received
- "personal fields sent to cloud: **0**"

A guard (`src/lib/pii.ts`) scans every cloud request for Aadhaar, PAN, phone, account, IFSC, date and email patterns, plus the user's own name words. If it finds one, it blocks the request.

```mermaid
flowchart LR
  A[Photos of Aadhaar, PAN,<br/>bank, UAN profile] -->|ONLY_ON_DEVICE| N[Gemini Nano<br/>in Chrome]
  N -->|fields JSON| R[Rules in code<br/>match grid + score]
  R -->|issue codes only| G{PII guard}
  G -->|PREFER_ON_DEVICE| S[Summary]
  G -->|ONLY_IN_CLOUD| T[Fix plan in 7<br/>Indian languages]
  R --> F[Firestore: anonymous counts,<br/>rule enforces piiFieldsToCloud == 0]
  RC[Remote Config:<br/>cloud model, rules version] --> G
```

### Firebase products used
- **Firebase AI Logic** (`firebase/ai`): hybrid inference with Gemini Nano on device and Gemini (`gemini-3.5-flash-lite`) in the cloud, through the Gemini Developer API.
- **App Check** with reCAPTCHA Enterprise (Fraud Defense) protects the Gemini API. A debug token is used on localhost.
- **Remote Config** holds the cloud model name and the rule-table version, so they can change without a redeploy.
- **Authentication**: anonymous sign-in, with no account needed.
- **Cloud Firestore** stores anonymous usage counts only. [`firestore.rules`](firestore.rules) rejects any write that is not counts, or whose `piiFieldsToCloud` is not `0`.
- **Hosting** serves the live app.

## Try it (judges)
1. Open **https://pf-ready.web.app** in **desktop Chrome**.
2. Click **"See a sample"** (or *Try a sample* on the documents screen). There are five fictional people, each with specimen document images in `public/specimens/`:
   - **Meena:** everything matches.
   - **Divya:** everything matches, with a masked Aadhaar (only the last 4 digits shown).
   - **Arun:** the day and month of the date of birth are swapped in EPFO.
   - **Karthik:** initials differ, the bank account is in another name, and the exit date is not marked.
   - **Suresh:** EPFO has a different Aadhaar linked and the wrong gender, and bank KYC is not approved.
3. With Gemini Nano available, the specimen images are read on device; you see the "On this device" badges. Without it (for example on a phone), the on-device text scanner reads them instead, and the rest of the app works the same.
   You can also **upload** your own photo or **take one with the camera** (in-app camera on a laptop, the phone's own camera on a phone). As you check each field, it shows whether it **matches** the other documents. If one or two letters differ (a likely misread), it offers the other documents' spelling.
4. Click **Check my claim**. Each problem is explained in one plain sentence, with the values side by side. Then switch the fix plan to **தமிழ்**, **हिन्दी**, **తెలుగు**, **ಕನ್ನಡ**, **മലയാളം**, **मराठी** or **বাংলা**, then open the **privacy receipt**.
   Click **Write my request** to get a request letter for your employer's HR team. **Gemini in the cloud writes it from issue codes only, with blanks; this device fills the blanks** with your name, UAN and dates (highlighted in green).
5. Turn off Wi-Fi and run it again. The checks and the English plan still work, and the Indian-language plans say they need the cloud.

6. **On a phone:** open the same link. Mobile browsers have no Gemini Nano yet, so an on-device text scanner reads the photos instead. The photo still never leaves the phone, and the checks run on the phone too, and the short summary falls back to the cloud with issue codes only (`PREFER_ON_DEVICE`). You can add PF Ready to your home screen; after the first visit it opens offline.

**To enable Gemini Nano:** Chrome 139+ on desktop with about 22 GB free disk. If it isn't already on, enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and restart. The first check downloads the model; the header shows the progress.

## Which device, online or offline

| | Laptop, desktop Chrome | Phone, any browser |
|---|---|---|
| Read document photos | Gemini Nano, on the laptop (`ONLY_ON_DEVICE`) | Text scanner on the phone (Tesseract.js, WebAssembly). Photos are never uploaded |
| Compare fields, score, order the fixes | Code, on the laptop | Code, on the phone |
| Two-line summary | Gemini Nano, on the laptop (`PREFER_ON_DEVICE`) | Gemini in the cloud, issue codes only |
| Fix plan in English | Built-in text | Built-in text |
| Fix plan in 7 Indian languages | Gemini in the cloud, issue codes only (`ONLY_IN_CLOUD`) | Same |

**Offline:** after the first visit a small service worker (`public/sw.js`) lets the app open without a network. It caches only the app's own files, never photos or fields. Reading, checking, the score and the English plan all work offline; the Indian-language plans say they need the cloud.

**Online only:** the first page load, the one-time Gemini Nano download in Chrome, the Indian-language plans, Firebase sign-in, App Check, Remote Config and the anonymous usage count.

## Run locally
```bash
npm install
cp .env.example .env.local   # fill from your Firebase project's web app config
npm run dev                  # http://localhost:5173
npm test                     # 25+ unit tests: rules, PII guard, AI parsing
```

## What was built during the hackathon
Everything in this repository was written during the #BuildHybridAI submission period (Nov 2026). No pre-existing project code is reused. The app uses standard open-source libraries (React, Vite, Tailwind, Vitest) and AI coding assistance.

## Accuracy
On-device extraction on the specimen set (5 people, 20 photo-realistic documents including front-and-back ID prints with a 16-digit VID, clean and deliberately bad photos, 3 runs): **98.9% of fields on clean photos and 98.5% on bad photos**, about 3 s per document. No Aadhaar number was missed; every other miss was one letter or digit that a cross-check flags. Aadhaar cards that also print a 16-digit VID are handled by "AI reads, code decides": the model lists every 4-4-4 number and code picks the one that passes the checksum. See [docs/results.md](docs/results.md).

Without Gemini Nano (phones), the on-device text scanner and the fixed rules read **88 of 90 fields (97.8%)** on the 20 specimen photos; both misses were father's names, which no check uses. Run `npm run eval:ocr`. Real phone photos will score lower, so every field stays editable and is cross-checked against the other documents as you type.

## Limits, honestly
- Gemini Nano runs only in **desktop** Chrome, and on the web it reads English, Japanese, Spanish, German and French. Indian documents usually have English text alongside the local language; Tamil-only fields are typed by hand.
- The rules come from public guidance ([docs/sources.md](docs/sources.md)). PF Ready is an independent tool, not affiliated with EPFO, UIDAI or the Income Tax Department. Always confirm on the official portal.
- The Android robot is reproduced from work created and shared by Google (CC BY 3.0). Photos of people are AI-generated with Gemini and show fictional people.
- All people, numbers and documents in this repository are fictional **SPECIMEN** data. The portraits are drawn in code (`tools/make_specimens.py`).
