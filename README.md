# Rewind Lite – Year-in-Review Analyst

A single-page React + Vite + Tailwind web app powered by **Gemini 2.5 Flash** (`@google/genai`) that turns your year's journals, expense logs, and calendar exports into evidence-grounded insights, Q&A, a realistic quarterly plan, and a privacy-checked shareable story.

## Features

1. **Upload**: Client-side parsing for `.txt`, `.md`, `.csv`, and `.ics` into numbered evidence items `{ id, source, date, text }`. Includes a **Load sample data** button with a realistic 12-month journal, expense CSV, and calendar export.
2. **Insights**: Uses `gemini-2.5-flash` with `responseSchema` to return `{ id, title, insight, type, evidence_ids, confidence, caveat }`.
   - Every claim cites `evidence_ids` with an expandable **Evidence Drawer**.
   - Insights supported by `< 3` evidence items are automatically marked **`thin`** with a plain caveat.
3. **Ask & Challenge**:
   - **Ask**: Grounded Q&A citing `[E12]`-style IDs and returning `"not enough evidence"` when unsupported.
   - **Challenge this**: Submit a counter-reason on any insight card; Gemini re-evaluates and returns `revised` or `defended` + `why`.
4. **Plan**: Generates a realistic next-year quarterly plan (`Q1`–`Q4`) with goals linked to insight IDs and sized to last year's real capacity.
5. **Story**: Every evidence item and insight has a **🔒 Private** toggle. Generates a Markdown story using **only** non-private items, then runs a **second Gemini pass** to verify no private content leaked. Supports Copy and Download `.md`.
6. **Persistence**: All state (and optional API key) persists in `localStorage`.

## Architecture

```text
rewind-lite/
├── src/
│   ├── components/
│   │   ├── ApiKeyBanner.tsx
│   │   ├── TabNav.tsx
│   │   └── tabs/           # UploadTab, InsightsTab, AskTab, PlanTab, StoryTab
│   ├── data/
│   │   └── sampleData.ts   # 12-month sample .md, .csv, and .ics
│   ├── hooks/
│   │   └── useLocalStorage.ts
│   ├── parsers/
│   │   └── parseFiles.ts   # Client-side .txt, .md, .csv, .ics parsers
│   ├── services/
│   │   ├── gemini.ts       # @google/genai (gemini-2.5-flash) + responseSchema calls
│   │   └── privacy.ts      # Grounding (<3 -> thin) & 🔒 privacy filtering
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   └── main.tsx
└── tests/                  # Separate Vitest test suite
    ├── parsers.test.ts
    └── privacy.test.ts
```

## Setup & Running Locally

```bash
npm install
cp .env.example .env   # optional: set VITE_GEMINI_API_KEY, or enter key in the UI
npm run dev
```

## Live Deployment (No API Key Needed for Visitors)

Includes a Vercel serverless proxy at `api/gemini.ts` that keeps your key private on the server:
1. Push this repo to GitHub and import it in **Vercel**.
2. In Vercel Project Settings → **Environment Variables**, add `GEMINI_API_KEY` (your free-tier Google AI Studio key).
3. Deploy — visitors can generate Insights, Ask, Plan, and Story immediately without entering an API key (or they can optionally paste their own key in the top bar).

## Testing

Run the separate `tests/` suite with Vitest:

```bash
npm test
```

Verify TypeScript and production bundle:

```bash
npm run build
```
