# On-device extraction accuracy

Measured on 30 Nov 2026 with **Gemini Nano in Chrome on an Apple-silicon MacBook**. It used the app's own prompts, per-document JSON schemas (`responseConstraint`) and parser (`src/lib/ai.ts`). The test set is the 12 specimen images in `public/specimens/` (3 fictional people × 4 documents). Each was run twice: once clean, and once as a deliberately "bad photo" (rotated 4°, downscaled to 640 px, blurred, darker, JPEG quality 45).

| Set | Fields checked | Correct | Accuracy | Avg time per document | Slowest |
|---|---|---|---|---|---|
| Clean photos | 54 | 54 | **100%** | 2.1 s | 3.2 s |
| Bad photos | 54 | 50 | **92.6%** | 2.2 s | 3.4 s |

**The 4 misses (bad photos only)** were all digits: two last-4 digits on a profile screenshot, one dropped digit in a UAN, and one account last-4 digits.

**Why a misread can't silently pass a claim:**
- Every extracted value is shown to the user in an editable field before the check runs.
- Numbers are cross-checked across documents. A misread Aadhaar or bank last-4 makes the Aadhaar or bank row turn red ("will be rejected") rather than green, so a misread leads to a false *alarm* that the user can correct, not a false *pass*.
- Aadhaar numbers must also pass the Verhoeff checksum.

**Not measured:** real phone photos of real documents (we use only fictional specimens), and documents with no English text (Gemini Nano on the web does not read Tamil).
