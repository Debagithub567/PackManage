# Final acceptance fixes

Verified 2 December 2026. Scope is the five reported acceptance issues; approved
CSS and layout styling, backend service wiring, API key and model are unchanged.
No deployment was performed.

## Changes

- Questions use Submit answer and Answer later. Submit composes the existing
  record/apply operations, displays canonical affected values/instructions, and
  offers Confirm answer & resolve. Resolution and revision approval remain
  separate. Questions without explicit targets require manual instruction review;
  the UI says when nothing was applied automatically.
- Specific-value questions reject common acknowledgement-only responses,
  including “yup i know”, during recording, application and resolution. Invalid
  existing answers also remain approval/finalization blockers. This is a basic
  guard, not general semantic validation of arbitrary human answers.
- Review buttons read Preview draft and Approve & generate brief. The latter
  retains the controller's explicit finalization check and transition to handoff.
- Finalization blockers lead with element names or full question/conflict
  descriptions, state the next required action, and retain IDs as secondary text.
- The AI prompt explicitly preserves supplied pack-weight targets and distinguishes
  the exact requested claim from similar artwork wording. Provider-only match
  metadata lets normalization clear unreliable current values/boxes and require
  clarification without changing the shared workspace/API response contracts.
- Normalization previously used a literal substring test for sensitive copy,
  including weight elements labelled as claims. That could strip “500g” when the
  source supplied “500 g”. Comparison now tolerates number/unit spacing. A narrow
  fallback retains unambiguous explicit net pack-weight targets from cited source
  lines, including when the provider left the value null; redundant targeted
  weight questions are removed. Ambiguous weights remain unknown. Nutrition,
  regulatory and other unsupported replacement safeguards remain in place.
- A source-supported old claim that differs from observed claim wording is not
  silently substituted. Unlocated/uncertain revisions lose their current value,
  page and box, receive safe confirmation instructions and a blocking location
  question. Existing location questions are reused instead of duplicated.

There was no saved raw response from the original personal acceptance incident,
so it cannot be attributed exclusively to Gemini or normalization. The local
failure path is reproduced by focused regressions; both layers now address it.

## Verification

- `npm run check` and `npm run build`: passed.
- `npm run check:core`: passed existing contract/review/normalization/PDF engine
  checks plus focused regressions for acknowledgement rejection, invalid-answer
  finalization blockers, explicit 380→500 g retention, missing/format-varied
  values, removal of redundant weight questions, ambiguous targets, and clearing
  mismatched/unlocated claims without inventing current values or boxes.
- `S7_ANALYSIS_FILE=artifacts/s7/live-analysis.json npm run check:s7`: passed the
  revised browser flow with recorded real Gemini data (9 revisions, 4 questions).
  Verified acknowledgement error, single submit, answer later, instruction review
  and explicit confirmation, separate revision approval, new action labels,
  finalization/handoff, synchronized annotations, draft/approved PDFs, original
  SHA-256 fidelity, PNG/JPEG/PDF processing and error recovery. No extra AI call.
- `node experiments/check-acceptance.mjs`: one live Gemini request through the
  existing production API using synthetic artwork showing 380 g,
  “Natural Plant-Based”, and a nutrition panel. The existing
  `gemini-3.5-flash-lite` returned 3 revisions and 2 questions in 5,257 ms:
  500 g was retained with no weight replacement question; the requested missing
  “6 plant-based foods” claim had null current value/page/box and a blocking
  clarification; nutrition values remained null. Missing-element UI rendered,
  approval remained blocked and no browser exceptions occurred.

Test inputs, raw response and screenshots are local ignored artifacts under
`artifacts/acceptance/`; no credentials or local artifacts are tracked. Earlier
S7 results remain historical records; the browser smoke now uses the new labels
and clarification interactions.

Remaining limits: AI visual interpretation and free-form answer adequacy still
require human review. The basic guard catches common acknowledgement-only answers,
not every possible meaningless response. Session-only state, selected-page limits
and PDF font/preview limits are unchanged. No known blocker remains for recording
and deployment preparation. Deployment itself is not included in these fixes.
