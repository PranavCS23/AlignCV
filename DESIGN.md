# AlignCV — Career Studio design system

## Product premise

AlignCV helps a candidate collect professional evidence, understand how that evidence relates to a role, and decide how to present it. The resume remains the source of truth. The candidate controls every change.

## Information architecture

- `/` — focused resume and job-description submission.
- `/results` — editorial review report, summary first.
- `/workspace` — separate suggestion editing and export workspace.
- `/career-vault` — searchable local archive of career achievements.
- `/career-intelligence` — deterministic resume text observations.
- `/bullet-coach` — evidence-based sentence improvement.
- `/privacy` — clear explanation of temporary review data and local Career Vault storage.

## Visual system

- Soft white `#F7FAF8` — page background.
- Mist mint `#E4F0EB` — supportive surfaces.
- Deep teal `#075B50` — brand and primary controls.
- Forest `#173D36` — high-emphasis text and occasional dark surfaces.
- Warm amber `#F2B824` — primary analysis action.
- Muted sage `#64766F` — supporting text.
- Border `#D5E3DD` — quiet structure.

Display headings use Georgia / Times New Roman with a restrained editorial character. Body and controls use a system sans-serif stack. Labels use sentence case. Content line lengths should remain comfortable and readable.

## Page-specific composition

### Upload
One task: provide a resume and target job. Use two peer input columns, a concise mode selector and one primary action. Do not put report widgets or career tools on this page.

### Results
A report, not an analytics dashboard. Show the executive summary first, then expandable requirement evidence, then the next action into the editing workspace. Writing-quality and wording-pattern observations are secondary and expandable.

### Editing workspace
A focused editing environment. Compare original and proposed wording, show rationale and evidence, allow edit/accept/reject/undo, then preview and export only accepted changes.

### Career Vault
An archive first, capture on demand. Existing records remain in `aligncv.achievement-bank.v1`. The form opens only when the user chooses to add an achievement. Local storage and backup behavior must be explicit.

### Career Intelligence and Bullet Coach
Each tool has a dedicated page with a short explanation, useful controls and clear result states. Keep deterministic checks distinct from AI-generated suggestions.

## State and privacy

- Active analysis is stored in `sessionStorage` under `aligncv.analysis-session.v1` so the same tab can move between report and workspace.
- Resume content is not placed in URLs and is not persisted to localStorage by the analysis flow.
- Session storage is temporary, but not encrypted. Explain this honestly.
- Career Vault stays in browser `localStorage` under its existing key and is not automatically sent to the AI or inserted into resumes.
- Preserve existing API contracts and provider configuration.

## Motion

The homepage career gallery is the expressive motion moment. Functional pages use short, restrained transitions for disclosure, decisions and feedback. Respect `prefers-reduced-motion`; do not hijack scrolling or animate routine content without purpose.

## Anti-AI-slop

See `docs/ANTI-AI-SLOP-STANDARD.md`. It is a release requirement for both content and visual design.
