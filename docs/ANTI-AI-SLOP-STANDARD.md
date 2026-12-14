# AlignCV anti-AI-slop standard

This standard applies equally to product content and visual design. A polished interface with generic copy fails; excellent copy inside a templated interface also fails.

## Content

- Write for the candidate, not for an AI product marketer.
- Prefer concrete descriptions of what the feature does over claims such as "unlock potential", "supercharge", "revolutionary" or "next-generation".
- Use plain English, active voice and sentence case. Each sentence should do one job.
- Explain what happened and how to recover in error states. Do not use vague apologies or pretend a failure is a personality moment.
- Treat the supplied resume as the source of truth. Never invent skills, ownership, responsibilities, metrics, outcomes, credentials or dates.
- Label model estimates as estimates. Never present evidence coverage as an ATS score or hiring prediction.
- Describe missing evidence as "not found in the supplied resume", never as proof that the candidate lacks the skill.
- Explain that wording-pattern checks are not AI detectors.
- Keep the candidate in control: suggestions are drafts, and only accepted suggestions enter the export.
- Do not claim storage, privacy, security or provider behavior that the implementation does not support.

## Visual design

- Give each page a composition suited to its task; do not reuse one card grid everywhere.
- Avoid decorative gradients, glows, glassmorphism, repeated identical rounded cards and generic AI illustrations without a product-specific purpose.
- Use typography, alignment, whitespace and grouping before adding containers or borders.
- Use the career-evidence gallery as the expressive visual signature. Keep analysis and editing surfaces calm and precise.
- Motion must communicate a state change or support the homepage story. No scroll hijacking, gratuitous parallax or routine animation on every element.
- Respect reduced motion, keyboard access, readable contrast and responsive layouts.
- Build real controls and real states. A visual affordance must not imply functionality that does not exist.

## Required review before release

### Content review
- Read every visible heading, helper sentence, placeholder, empty state, loading state and error message.
- Remove repeated, inflated or generic language.
- Verify all claims against actual functionality and API output.
- Check that all analysis caveats remain visible and understandable.

### Visual review
- Inspect the actual browser rendering at desktop and mobile sizes.
- Exercise empty, loading, error, success, selected, expanded and disabled states.
- Check focus visibility, keyboard operation and reduced-motion behavior.
- Confirm that the page's visual hierarchy matches its primary task.
- Do not claim visual verification based on source inspection or a successful build alone.
