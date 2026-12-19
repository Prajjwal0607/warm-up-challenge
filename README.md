# Rewind Lite – Year-in-Review Analyst

A single-page React + Vite + Tailwind web app that turns your year's journals, expense logs, and calendar exports into evidence-grounded insights, Q&A, a realistic quarterly plan, and a privacy-checked shareable story.

* **Live App:** https://promptwar-flax.vercel.app
* **Repository:** https://github.com/Prajjwal0607/warm-up-challenge

---

## Demo Login Flow

The app opens with an authentication screen ([`src/components/AuthScreen.tsx`](src/components/AuthScreen.tsx)) persisted in `localStorage` (`rewind_auth_user`):

* **Demo Email:** `demo@rewindlite.app`
* **Demo Password:** `rewind2026`
* Click **Use Demo** to auto-fill the credentials in one click, then **Sign In**.
* Use the **Sign out** button in the top-right header at any time to return to the login screen.

---

## Analysis Engine (Free Local Model + Optional Gemini API)

* **Works Out-of-the-Box (No API Key Needed):** By default, the app runs in **Free Local Model** mode ([`src/services/localAnalyst.ts`](src/services/localAnalyst.ts)), so visitors and reviewers can test all 5 tabs immediately without entering an API key.
* **Optional Gemini Upgrade:** For deeper AI evaluation, paste your Gemini API key in the top **Analysis Engine** bar (stored only in your browser's `localStorage`) and choose a model from the dropdown:
  * `gemini-2.5-flash` (Balanced • Default)
  * `gemini-2.5-pro` (Deepest Reasoning)
  * `gemini-2.5-flash-lite` (Fastest)
  * `gemini-2.0-flash` (Previous Gen)
* **Serverless Proxy Option:** [`api/gemini.ts`](api/gemini.ts) supports routing requests through Vercel if you configure `GEMINI_API_KEY` in Vercel Environment Variables.

---

## Features (5 Tabs)

1. **Upload**: Client-side parsing for `.txt`, `.md`, `.csv`, and `.ics` into numbered evidence items `{ id, source, date, text }`. Includes a **Load sample data** button (12-month journal, expenses CSV, and calendar export) plus a standalone CSV file at [`sample-data/2026-year-in-review.csv`](sample-data/2026-year-in-review.csv).
2. **Insights**: Returns `{ id, title, insight, type, evidence_ids, confidence, caveat }` with an expandable **Evidence Drawer**. Any insight supported by `< 3` items is automatically marked **`thin`** with a plain caveat.
3. **Ask & Challenge**:
   * **Ask**: Grounded Q&A citing `[E12]`-style IDs and returning `"not enough evidence"` when unsupported.
   * **Challenge this**: Submit a counter-reason on any insight card to get a `revised` or `defended` verdict + `why`.
4. **Plan**: Realistic next-year quarterly plan (`Q1`–`Q4`) with goals linked to insight IDs and sized to last year's real capacity.
5. **Story**: Every evidence item and insight has a **🔒 Private** toggle. Generates a Markdown story using **only** non-private items, then runs a second leak check to verify no private content leaked. Supports **Copy Markdown** and **Download `.md`**.
6. **Persistence**: All evidence, insights, chat history, plan, story, auth session, selected model, and optional API key persist in `localStorage`.

---

## Architecture

```text
warm-up-challenge/
├── api/
│   └── gemini.ts                  # Optional Vercel serverless proxy for Gemini 2.5
├── sample-data/
│   └── 2026-year-in-review.csv    # Standalone CSV for upload & privacy testing
├── src/
│   ├── components/
│   │   ├── ApiKeyBanner.tsx       # Local Mode status, Gemini model selector & key input
│   │   ├── AuthScreen.tsx         # Demo login screen (demo@rewindlite.app / rewind2026)
│   │   ├── TabNav.tsx             # Upload | Insights | Ask | Plan | Story
│   │   └── tabs/                  # UploadTab, InsightsTab, AskTab, PlanTab, StoryTab
│   ├── data/
│   │   └── sampleData.ts          # Built-in 12-month sample .md, .csv, and .ics
│   ├── hooks/
│   │   └── useLocalStorage.ts     # Persistent state hook
│   ├── parsers/
│   │   └── parseFiles.ts          # Client-side .txt, .md, .csv, .ics parsers
│   ├── services/
│   │   ├── gemini.ts              # @google/genai + responseSchema + fallback routing
│   │   ├── localAnalyst.ts        # Zero-key local analysis engine
│   │   └── privacy.ts             # Grounding (<3 -> thin) & 🔒 privacy filtering
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   └── main.tsx
├── tests/                         # Separate Vitest test suite (12 tests)
│   ├── localAnalyst.test.ts
│   ├── parsers.test.ts
│   └── privacy.test.ts
├── vercel.json                    # Vite build & dist output config
└── README.md
```

---

## Setup, Testing & Deployment

```bash
npm install
npm test        # Runs all 12 Vitest tests in tests/
npm run build   # Type-checks (tsc -b) and builds dist/
npm run dev     # Starts local dev server
```
