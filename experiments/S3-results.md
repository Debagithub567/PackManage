# S3 — core analysis engine

Completed 2 December 2026. Real Gemini calls on uploaded synthetic packaging;
no canned analysis, paid billing changes, deployment, or final frontend work.

## Implemented

- One multimodal call using configurable `GEMINI_MODEL` (verified:
  `gemini-3.5-flash-lite`) and images/text from 1–4 selected pages.
- Reusable prompt for explicit and inferred changes, graphic/text localization,
  unknown values, conflicts, protected elements and authorized future dependencies.
- Provider schema derived from S2 types, plus local schema/source/link validation.
- Pending review and unverified locations assigned by application code. Invalid
  boxes become null with warnings; fabricated quotes/links fail the response.
- Unsupported replacement copy for sensitive declarations/claims is cleared and
  missing replacements receive blocking clarification questions.
- S2-compatible `/api/analyze`, browser analysis service, reused S1 preprocessing,
  and a temporary page consuming the actual response through `useWorkspace`.
- Supplied answers remain inspectable and reusable without carrying over approvals.

## Actual successful checks

| Live case | Result |
| --- | --- |
| Complete change request | 6,800 ms; eight revisions (seven direct, one indirect), six questions; text and graphic boxes; repeated weight on original pages 1 and 2; ORCHARD protection |
| Different email, same artwork | 3,687 ms; three revisions, one blocking conflict about stated 500 g versus observed 480 g, one future barcode dependency; 700 g instead of 600 g; authorized barcode removal with null replacement and no blocking barcode-number question |
| Supplied tagline answer | 6,028 ms; exact supplied copy reused, answer source retained, no automatic revision approval |

The complete request kept nutrition and marketing replacements unknown and linked
questions to relevant revisions. All live responses passed the unchanged S2
schemas. The browser controller entered review with pending proposals and no page
errors. Sources, links, invalid-box fallback, supplied-answer preservation and
unsupported-copy handling also passed focused offline checks. TypeScript and the
production build passed.

Evidence: ignored `artifacts/s3/complete.json`, `dynamic-conflict.json`,
`supplied-answer.json`, `complete-annotations.png`, and `results.json`.

## Limits and remaining work

Initial checks exposed incorrect direct/indirect classification and a discrepancy
reported only as a warning. Prompt/schema descriptions were corrected and the
essential checks rerun successfully. Model interpretation remains probabilistic;
the server validates structure/evidence, not exhaustive factual correctness.
Sensitive-value checking is conservative and may ask for exact replacement copy.
Dense commercial artwork, scanned small print, and production deployment remain
untested. No regulatory certification is provided.

S4 adds the reusable interactive annotation viewer and linked revision selection.
The temporary page only retains the S1 overlay for inspection. The test draft PDF
adapter covers its first selected page; complete designer package export is S6.
