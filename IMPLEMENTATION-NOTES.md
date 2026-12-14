# AlignCV implementation notes

## What changed in this pass

- Split the original combined page into a focused upload page, a summary-first results report and a separate editing workspace.
- Added a versioned browser-session analysis handoff at `aligncv.analysis-session.v1`.
- Kept `/api/analyze`, `/api/coach` and `/api/credits` unchanged.
- Added dedicated Career Vault, Career Intelligence, Bullet Coach and Privacy routes.
- Kept Career Vault's existing `aligncv.achievement-bank.v1` key and record shape.
- Added Career Vault search and JSON backup import while retaining export.
- Added a written content and visual anti-AI-slop release standard.

## Verification performed in this environment

- TypeScript: `node node_modules/typescript/bin/tsc --noEmit` — passed.
- ESLint: `node node_modules/eslint/bin/eslint.js app components lib` — passed.
- Production build: not completed. The supplied dependency tree contains the macOS SWC binary only; this Linux environment attempted to fetch the Linux SWC package, but network DNS access was unavailable.
- Browser visual QA: not performed in this environment. Please inspect the actual app locally at desktop and mobile widths before deploying.

## Local setup

1. Extract the ZIP.
2. Run `npm ci` in the project directory.
3. Copy `.env.example` to `.env.local` and add one provider key (Gemini, NVIDIA or Groq).
4. Run `npm run dev` and open `http://localhost:3000`.
5. Run `npm run build` locally before deploying.

The ZIP intentionally excludes `.env.local`, `node_modules`, `.next` and `.git`. Never commit provider keys.

## Important behavior

- The active resume review is held in sessionStorage for the current browser tab. It is not encrypted. Clearing the review removes it from the tab session.
- Career Vault remains local to the browser. Download a JSON backup before clearing browser data or moving devices.
- PDF and DOCX exports should be opened and checked in the intended document viewer before sending; pagination can vary.

## Resume export and interface refinement
- The resume preview and PDF/DOCX exports now use a structured, single-column format based on the user's uploaded one-page resume reference: centered name/title/contact, uppercase ruled section headings, bold role rows, compact bullets and monochrome typography.
- PDF export is capped at two pages. It retries with tighter type and spacing before showing an error rather than silently truncating or generating a third page.
- DOCX follows the same hierarchy; pagination may vary across Word/LibreOffice versions, so PDF remains the deterministic page-count output.
- Homepage and report headline sizes have been reduced. The upload CTA is a compact, visible deep-teal action rather than a full-width amber slab.
- The report's clear-review action is now a visible secondary button with confirmation. Suggestion actions have clearer hierarchy and restrained press/hover depth.
