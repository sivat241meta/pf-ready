# Where the rules come from

PF Ready's checks are fixed rules in code (`src/lib/rules.ts`, `src/lib/validators.ts`). The AI never decides whether a field matches. The rules below come from public guidance. Always confirm on the official EPFO member portal before filing.

| Rule in the app | Source |
|---|---|
| About 1 in 5 PF claims are still rejected | [Business Today, 7 Jul 2026](https://www.businesstoday.in/personal-finance/news/story/epfos-instant-pf-withdrawal-promise-has-a-catch-one-in-five-claims-still-gets-rejected-541466-2026-07-07); [AngelOne](https://www.angelone.in/news/personal-finance/1-in-4-pf-claims-rejected-why-epf-subscribers-face-delays-and-denials) |
| Name, date of birth and gender must match Aadhaar; small spelling differences fail verification | [Paytm: reasons for EPF rejection](https://paytm.com/blog/epf/common-reasons-epf-withdrawal-rejection-avoid-them/); [Goodreturns: EPF KYC guide 2026](https://www.goodreturns.in/classroom/epf-kyc-update-guide-2026-how-to-fix-pan-aadhaar-mismatch-on-the-uan-portal-1509369.html) |
| A date-of-birth mismatch is a leading cause of pension (EPS) rejection; EPFO no longer accepts Aadhaar as date-of-birth proof | [Outlook Money](https://www.outlookmoney.com/retirement/pension/epf-claim-settlement-why-epfo-rejects-the-claims-and-what-subscribers-can-do); [Business Standard](https://business-standard.com/finance/personal-finance/epfo-claim-rejected-or-returned-know-why-and-how-to-fix-errors-124120300644_1.html) |
| Corrections go through "Modify Basic Details" (employer approves) or a Joint Declaration | [LatestLY: fix PF claim rejection](https://www.latestly.com/india/news/pf-claim-got-rejected-here-is-how-to-fix-it-in-5-steps-and-update-epfo-kyc-7410491.html) |
| Bank KYC must be approved; claims are paid only to an account in the member's name | [Ujjivan SFB: PF claim rejected](https://www.ujjivansfb.bank.in/banking-blogs/personal-finance/pf-withdrawal-claim-rejected-reasons) |
| Aadhaar numbers end with a Verhoeff check digit, and the first digit is 2–9 | [Verhoeff algorithm](https://en.wikipedia.org/wiki/Verhoeff_algorithm) |
| PAN format `AAAAA9999A`; 4th letter `P` means an individual; 5th letter is usually the surname initial | [Permanent account number](https://en.wikipedia.org/wiki/Permanent_account_number) |
| IFSC format: 4 letters, `0`, then 6 letters or digits | [Indian Financial System Code](https://en.wikipedia.org/wiki/Indian_Financial_System_Code) |

## What is deliberately *not* checked

- Whether the PAN is actually linked to Aadhaar. Only the Income Tax portal knows that, so the app links there instead.
- Anything that needs EPFO's servers. PF Ready never logs in to EPFO and never sees your UAN password.
- Documents printed only in Tamil or another Indian language. Gemini Nano on the web reads English, Japanese, Spanish, German and French, so those fields are typed by hand.
