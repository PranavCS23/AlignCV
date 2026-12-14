# AlignCV — free testing build

An evidence-first resume humanization and job-description alignment prototype.

## What's included

- Next.js App Router + TypeScript + Tailwind CSS.
- Configurable OpenAI-compatible AI provider adapter: Gemini, Groq, OpenRouter, SambaNova or Together AI.
- Server-side `/api/analyze` endpoint; provider credentials never reach the browser.
- `/api/credits` endpoint and a 10-credit free local-testing allowance.
- Credit costs: Humanize = 1, JD Match = 1, Full experience (Humanize + Match + ATS notes) = 3.
- Credits are deducted only after a successful, valid model response.
- Per-suggestion accept/reject and download of accepted text.
- No database and no permanent resume storage.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env.local
```

Add your provider key and exact model ID to `.env.local`, then run:

```bash
npm run dev
```

Open http://localhost:3000.

To create a production build locally:

```bash
npm run build
npm start
```

## AI provider configuration

Set these server-side variables in `.env.local`:

- `AI_PROVIDER`: `gemini`, `groq`, `openrouter`, `sambanova` or `together`.
- `AI_API_KEY`: API key from that provider.
- `AI_MODEL`: exact model ID currently enabled for your account.
- `AI_BASE_URL`: optional override for an OpenAI-compatible chat-completions endpoint.

Default API endpoints are configured in `lib/ai-provider.ts`. The adapter keeps the app's analysis route independent of the chosen provider. Free-tier availability, model IDs, quotas and data-use terms are controlled by each provider and can change; check the provider dashboard before using real resumes.

## Free testing credits — important limitation

The first 10-credit allowance is held in a signed, HttpOnly browser cookie. It is suitable for local product testing and does not require a database or account setup. Clearing browser cookies resets the local allowance; it is not a secure identity-based quota and must not be treated as a production anti-abuse system. Concurrent requests can also race.

Before a public launch, replace this prototype ledger with authenticated, database-backed credits (recommended: Supabase Auth + Postgres transaction ledger / RPC). Grant 10 credits once per verified user, make deductions atomic, and add rate limiting and abuse controls. Never trust a balance sent by the browser.

Set `ALIGNCV_CREDIT_SECRET` to a long random value before production deployment. The local development fallback is intentionally not suitable for deployment.

## Privacy and product guardrails

- The application does not write resume text to a database or application logs.
- Resume and job-description text is sent to the configured AI provider for inference. Review that provider's data-use and retention terms before processing personal information.
- Suggestions are filtered to ensure the original passage exists verbatim in the supplied resume. This is a basic guardrail, not a guarantee that every rewrite preserves meaning; users must review every suggestion.
- Never invent or exaggerate skills, dates, metrics, employers, ownership or outcomes.
- Match analysis is guidance, not a hiring prediction or ATS pass guarantee.
- Humanization is a writing-quality goal, not a promise to evade AI detectors.

## API

### `GET /api/credits`

Returns the current browser testing balance and sets the signed cookie if it is a first visit.

### `POST /api/analyze`

JSON body:

```json
{
  "resume": "Plain-text resume, 40–18000 characters",
  "jd": "Job description, required except for humanize mode",
  "mode": "humanize | align | both"
}
```

The response includes suggestions, keyword overlap, ATS notes, guardrails and the updated credit balance. Errors do not deduct credits.

## Next milestones

1. Validate outputs with anonymised resumes and varied job descriptions.
2. Add PDF/DOCX parsing and export.
3. Add Supabase authentication and atomic user credit ledger.
4. Add rate limits, monitoring, provider cost tracking and a proper purchase flow.
5. Add opt-in resume history only after privacy and deletion controls are designed.
