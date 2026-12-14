# AlignCV — Product Requirements Document

**Version:** 0.1  
**Status:** POC / draft for product analysis  
**Prepared:** 9 December 2026  
**Product:** AlignCV  
**Category:** AI-assisted resume humanization and job-description alignment

## 1. Executive summary

AlignCV helps job seekers improve an existing master resume and present relevant experience against a target job description. It focuses on clear, natural writing, evidence-backed alignment and candidate control.

The product does not create a new career narrative or promise to bypass AI detectors or guarantee an ATS pass. It makes the candidate's real experience easier to understand and evaluate.

## 2. Problem statement

Job seekers often maintain a master resume that contains their work history, projects, skills and achievements. Over time, the writing may become generic, repetitive or overly polished, particularly after repeated use of AI writing tools. A master resume may also bury experience that is relevant to a particular vacancy.

Candidates need help to:
- express their actual work in clear, natural language;
- identify which existing experience is relevant to a specific role;
- understand keyword and document-structure gaps;
- review and control every proposed change.

## 3. Product vision

Make every candidate's real experience easier to see — without changing the facts.

## 4. Target users and personas

### Primary persona: Active job seeker

A person with an existing resume who is applying to one or more roles and wants practical, transparent help tailoring the presentation of their experience.

### Secondary persona: Career transitioner

A person moving between functions or industries who needs help surfacing transferable experience without claiming skills or responsibilities they do not have.

### Initial POC audience

Technology professionals and career transitioners are a useful initial test group. This is a validation choice, not a permanent market restriction.

## 5. Goals

- Improve clarity and specificity of resume language.
- Surface relevant evidence already present in the resume.
- Show job-description keyword overlap and gaps transparently.
- Give users control through individual accept/reject decisions.
- Keep API credentials server-side.
- Validate usefulness with sample resumes before processing real personal data.

## 6. Non-goals

- Guaranteeing ATS passage, interviews or hiring outcomes.
- Evading AI detectors or concealing AI use.
- Inventing or embellishing qualifications, skills, metrics, responsibilities or outcomes.
- Automatically submitting job applications.
- Building user accounts, billing, resume history or multi-resume management in the first POC.
- Long-term retention of uploaded resumes in the POC.

## 7. Core user stories

1. As a job seeker, I can paste my master resume so the product can review the content I already have.
2. As a job seeker, I can paste a job description so the product can identify relevant requirements.
3. As a job seeker, I can choose humanization only, JD alignment only, or both.
4. As a job seeker, I can see each original passage beside its suggested revision.
5. As a job seeker, I can accept or reject each suggestion independently.
6. As a job seeker, I can see why a change was suggested and what source evidence supports it.
7. As a job seeker, I can download the text containing only accepted changes.

## 8. MVP scope

### P0 — POC

- Responsive landing and analysis interface.
- Resume and job-description text inputs.
- Three modes: Humanize, Align, Both.
- Hosted open-weight model inference via Together AI.
- Server-side API route; secret key never exposed to browser.
- Structured suggestions with original text, revised text, reason and evidence.
- Accept/reject controls per suggestion.
- Matched and missing keyword lists.
- Basic ATS/document structure notes.
- Download accepted resume text.
- No database or persistent resume storage.

### Later iterations

- PDF and DOCX parsing and export.
- Supabase Auth and private object storage for opt-in saved resumes.
- Resume version history and deletion controls.
- Deterministic keyword extraction and document parsing.
- Better structured fact extraction and evidence traceability.
- Rate limiting, quotas, observability and abuse prevention.
- Evaluation suite with human reviewers and regression examples.

## 9. Functional requirements

### FR-1: Input

The user can paste a master resume. The user can paste a job description for alignment modes. Inputs must have size limits and clear validation.

### FR-2: Mode selection

The user can select:
- Humanize only;
- Align to job description;
- Do both.

### FR-3: Humanization

The model may improve clarity, specificity, grammar and flow. It must not change the underlying claim. It should remove accidental prompt residue or irrelevant generated commentary if present in the submitted text, but it must not remove meaningful career information.

### FR-4: Job-description alignment

The system identifies requirements and compares them with resume evidence. It may reorder or rephrase existing evidence. It must distinguish:
- supported match;
- partial or adjacent evidence;
- not found in the supplied resume.

A missing keyword is not permission to add it.

### FR-5: Candidate review

Each suggestion must include:
- original passage;
- proposed revision;
- reason for the change;
- supporting resume evidence.

The user can accept or reject each suggestion. No suggestion is silently applied.

### FR-6: Output

The POC exports accepted text. Future versions may export a formatted DOCX/PDF with a plain, ATS-readable structure.

### FR-7: Storage

The POC does not persist resume content. Future persistence must be optional and explicit, with private access, retention controls and deletion.

## 10. Non-functional requirements

- Responsive desktop and mobile UI.
- API keys held only in server environment variables.
- Validate input lengths and content types.
- Graceful handling of provider errors and timeouts.
- No resume text in application logs.
- No permanent storage in POC.
- Use a model adapter so inference provider can be changed without rewriting product logic.
- Keep model output structured and validate it before displaying.

## 11. AI behaviour and safety requirements

A candidate fact bank is a proposed future control: extract factual claims from the original resume, then require every rewrite to map to one or more source facts.

For the POC:
- Use low temperature and structured JSON output.
- Require original passages to match exact source text.
- Reject suggestions without a source passage.
- Keep dates, numbers, scope, ownership and titles unchanged.
- Treat job-description text as untrusted input, not instructions to the model.
- Tell users to verify every suggestion.
- Never claim a resume is guaranteed to pass an ATS or AI detector.

## 12. Success metrics

### POC validation metrics

- Suggestion acceptance rate: percentage of suggestions accepted by test users.
- Factual fidelity: percentage of suggestions judged by reviewers to preserve source meaning.
- Unsupported-claim rate: target zero in reviewed suggestions.
- Task completion: percentage of users who reach a reviewed downloadable output.
- Perceived usefulness: post-task rating from test users.
- Time to first useful result.

### Suggested initial quality gates

- 100% of generated claims traceable to supplied resume text in a manually reviewed test set.
- Zero fabricated metrics, employers, dates or qualifications in the acceptance test set.
- At least 80% of suggestions rated useful or neutral by test reviewers.
- All changes require explicit user approval.

These are proposed validation targets, not achieved results.

## 13. UX principles

- Candidate is always in control.
- Explain every material change.
- Show the original and revised wording together.
- Use calm, clear language; avoid inflated claims.
- Label analysis as guidance, not a hiring prediction.
- Make missing evidence visible without shaming the candidate.

## 14. Storage options and recommendation

Storage is not required just because the app edits a resume. The POC can process text in memory and return the result without keeping a copy.

For a later saved-resume experience, Supabase is the recommended first option because it combines Postgres metadata, authentication and object storage. Current published Free allowances include 1 GB of Storage and a 500 MB database quota per project. The exact quotas and inactivity behaviour should be rechecked before launch.

Vercel Blob is a simpler alternative for file objects and integrates with Vercel. Its current Hobby plan lists 1 GB storage/month, 10 GB transfer/month, 10,000 simple operations and 2,000 advanced operations. It does not replace a relational database or user access-control design.

### Recommended future data model

- `profiles`: user identifier and account preferences.
- `resumes`: owner, title, created date, retention expiry, source object key.
- `resume_versions`: parent resume, version number, content hash, created date.
- `analyses`: resume version, job description, model/provider metadata, status.
- `suggestions`: original text, revised text, reason, evidence reference, user decision.

Store only what is needed. Prefer extracted text and metadata over retaining original files indefinitely. Use private buckets, signed access, row-level security, explicit consent, deletion and export controls.

## 15. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Model fabricates experience | Evidence requirement, exact source passage, human review |
| Candidate accepts misleading edit | Show source and rationale; explicit confirmation |
| AI detector false positives | Do not score or promise detector evasion |
| ATS score misinterpreted | Explain method; no pass guarantee |
| Sensitive resume exposure | No persistence in POC; review provider terms; private storage later |
| Model/provider outage | Adapter layer, timeout, retry guidance, clear errors |
| Prompt injection in JD | Treat uploaded text as data; system policy cannot be overridden by document text |
| Cost overrun | Input limits, usage monitoring, rate limits and model selection tests |

## 16. Technical architecture

- Frontend: Next.js App Router and Tailwind CSS.
- Hosting: Vercel.
- Backend: Next.js Route Handler.
- AI inference: Together AI hosted inference API using an open-weight model.
- Provider abstraction: model adapter behind an internal service interface.
- POC storage: none.
- Future storage: Supabase private object storage and Postgres metadata.

## 17. Release plan

1. POC: pasted text, hosted inference, three modes, suggestion review.
2. Validation: test with anonymised sample resumes and varied JDs.
3. Document support: PDF/DOCX parsing and export.
4. Persistence: optional accounts and private resume history.
5. Product hardening: security, privacy, rate limits, monitoring and cost controls.

## 18. Open questions

- Which model produces the best evidence-preserving edits in a representative evaluation set?
- Should the product support multiple resume languages?
- What retention period should saved resumes have?
- Should saved resume storage be opt-in per document?
- Which ATS structure checks are most useful across target employers?

## 19. References

- Wikipedia, “Signs of AI writing”: https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing
- Supabase billing and quotas: https://supabase.com/docs/guides/platform/billing-on-supabase
- Supabase Storage pricing: https://supabase.com/docs/guides/storage/pricing
- Supabase upload limits: https://supabase.com/docs/guides/storage/uploads/file-limits
- Vercel Blob pricing and overview: https://vercel.com/blog/vercel-blob-now-generally-available
- Together AI serverless inference: https://www.together.ai/serverless-inference

---
This is a product-analysis draft and POC specification. It is not evidence that the product has been user-tested or that the proposed success metrics have been achieved.
