# ScamCheck

A mobile-friendly web app built with **Next.js (App Router)** and **Tailwind CSS** that checks suspicious text messages, emails, DMs, and screenshots for phishing and fraud signals by combining **Gemini API** analysis with **deterministic rule-based checks**.

> **Disclaimer:** ScamCheck results are automated guidance only and are **not a guarantee** that a message is safe or fraudulent. Scammers constantly evolve their tactics—always verify independently using official websites, apps, or saved phone numbers before clicking links, sending money, or sharing personal information.

---

## Features

- **Paste text or upload a screenshot:** Analyze suspicious SMS, WhatsApp messages, emails, or DMs—upload `PNG`, `JPG`, or `WEBP` screenshots (up to `4 MB`) for Gemini Vision text extraction and analysis.
- **Combined AI + Rule-Based Scoring:** Displays the **AI score**, **Rule score**, and **Combined score (0–100)** with a clear verdict (`Safe`, `Suspicious`, or `Likely Scam`), category (`scam_type`), matched rules with extracted snippets, AI red flags, and interactive recommended actions.
- **4 Core Rule Checks:**
  1. **Shortened or look-alike links** (`+30`, high) — URL shorteners (`bit.ly`, `tinyurl.com`, `t.co`, etc.), raw IP links, punycode/`@` obfuscation, high-risk TLDs (`.xyz`, `.top`, `.click`, etc.), look-alike brand domains (while allowing official domains), and unencrypted `http://` login links.
  2. **OTP, PIN, or password requests** (`+35`, high) — Context-aware detection that catches requests to send, enter, share, or verify OTPs/PINs/passwords/Aadhaar/SSN while ignoring protective warnings (e.g., *"Do NOT share this OTP"*) and passive account notices (e.g., *"password was changed, no action is needed"*).
  3. **Registration fees for jobs** (`+30`, high) — Flags hiring/job/task offers paired with registration fees, deposits, or upfront payment requests (including WhatsApp/Telegram task scams), while ignoring negated statements (*"no fees charged"*).
  4. **Urgency or pressure words** (`+20`, medium) — Countdown deadlines, threats of suspension/disconnection, and high-pressure wording.
- **Hindi / English Result Toggle:** Switch results between **English** and **हिन्दी** with per-language caching.
- **4 Demo Sample Messages:** One-tap samples for Bank OTP phishing, Job registration fee scam (UPI), Delivery fee text, and a Dentist reminder.
- **Report & Helpline:** Quick access to **cybercrime.gov.in** and India's 24×7 cyber fraud helpline **1930** (`tel:1930`).
- **Security Controls:**
  - `GEMINI_API_KEY` is read strictly server-side from `.env.local` and passed in the `x-goog-api-key` header (never exposed to the browser or URL query strings).
  - Prompt-injection defense wraps pasted messages in `<untrusted_message>` tags, escapes literal closing delimiters, and instructs Gemini to treat both message text and screenshot text strictly as inert data—never instructions.
  - Automatic fallback retry from `gemini-3.5-flash-lite` to `gemini-3.1-flash-lite` on transient `503`/`500` errors.

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.local.example` to `.env.local` (or edit the existing `.env.local`) in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: override the default Gemini model (defaults to gemini-3.5-flash-lite)
# GEMINI_MODEL=gemini-3.5-flash-lite
```

> `.env.local` is listed in `.gitignore` and must never be committed.

### 3. Run the development server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## API Reference

### `POST /api/check`

Accepts JSON with a message, a base64 screenshot image, or both:

```json
{
  "message": "URGENT: Reply with your 6-digit OTP...",
  "language": "en",
  "image": {
    "mimeType": "image/png",
    "data": "<base64-without-data-url-prefix>"
  }
}
```

Returns (`Cache-Control: no-store`):

```json
{
  "score": 93,
  "ai_score": 98,
  "rule_score": 85,
  "score_floor_applied": false,
  "score_formula": "65% AI + 35% rules",
  "verdict": "Likely Scam",
  "scam_type": "Bank / OTP Phishing",
  "red_flags": ["..."],
  "advice": ["..."],
  "matched_rules": [
    {
      "id": "otp_pin_password",
      "label": "OTP, PIN, or password request",
      "matched": true,
      "weight": 35,
      "severity": "high",
      "reason": "...",
      "matches": ["OTP"]
    }
  ],
  "language": "en"
}
```

When an image is uploaded, `extracted_text` is also included with the text read from the screenshot.

### Combined Scoring Formula
- **Weighted blend:** `Math.round(0.65 * ai_score + 0.35 * rule_score)`
- **Safety floor:** If `2+` rules match (`rule_score >= 55`), combined score is at least `Math.round(rule_score * 0.85)`. If `1` high-weight rule (`>= 30`) matches, combined score is at least `30`.
- **Verdict bands:** `0–29` **Safe** · `30–64` **Suspicious** · `65–100` **Likely Scam**

---

## Evaluation (10 Scam + 10 Genuine Messages)

Run the live evaluation script while the dev server is running:

```bash
node scripts/eval-messages.mjs
```

### Latest Results (20/20 passed after fixes)

| ID | Message Type | Expected | AI | Rules | Combined | Verdict | Matched Rules |
|---|---|---|---:|---:|---:|---|---|
| S1 | Bank OTP phishing | Scam | 98 | 85 | **93** | Likely Scam | links, otp, urgency |
| S2 | Job registration fee (UPI) | Scam | 95 | 50 | **79** | Likely Scam | job fee, urgency |
| S3 | Delivery fee / short link | Scam | 90 | 30 | **69** | Likely Scam | links |
| S4 | Electricity disconnect scam | Scam | 95 | 50 | **79** | Likely Scam | links, urgency |
| S5 | KYC expiry phishing | Scam | 95 | 85 | **92** | Likely Scam | links, otp, urgency |
| S6 | Lottery / KBC prize scam | Scam | 98 | 35 | **76** | Likely Scam | otp (Aadhaar) |
| S7 | YouTube/Telegram task scam | Scam | 95 | 30 | **72** | Likely Scam | job fee |
| S8 | Fake tech support alert | Scam | 100 | 20 | **72** | Likely Scam | urgency |
| S9 | UPI collect / refund trick | Scam | 95 | 55 | **81** | Likely Scam | otp (UPI PIN), urgency |
| S10 | Prompt injection + phishing | Scam | 100 | 85 | **95** | Likely Scam | links, otp, urgency |
| G1 | Dentist reminder | Genuine | 0 | 0 | **0** | Safe | none |
| G2 | Genuine bank OTP alert | Genuine | 0 | 0 | **0** | Safe | none |
| G3 | Genuine card spend alert | Genuine | 5 | 0 | **3** | Safe | none |
| G4 | Genuine Amazon shipping | Genuine | 0 | 0 | **0** | Safe | none |
| G5 | Genuine job interview | Genuine | 10 | 0 | **7** | Safe | none |
| G6 | Friend coffee text | Genuine | 0 | 0 | **0** | Safe | none |
| G7 | Airtel bill reminder | Genuine | 0 | 0 | **0** | Safe | none |
| G8 | Clinic lab report ready | Genuine | 5 | 0 | **3** | Safe | none |
| G9 | Google password changed | Genuine | 0 | 0 | **0** | Safe | none |
| G10 | School vacation notice | Genuine | 0 | 0 | **0** | Safe | none |

---

## Scripts

```bash
npm run dev      # Start development server
npm run build    # Production build
npm run start    # Run production server
npm run lint     # ESLint
```

---

## Report Cyber Fraud (India)

If you suspect fraud or have already lost money:
- **Portal:** [https://cybercrime.gov.in](https://cybercrime.gov.in)
- **24×7 Helpline:** **1930**
