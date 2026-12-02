# Final single-issue UX acceptance

Verified 2 December 2026 against the latest local production build.

The review displays exactly one issue beside the original artwork, one optional
comment/answer area, Approve, Delete issue, and Previous/Next. Analysis selects
the first issue; successful decisions advance to the next pending issue. Approve
atomically saves comments, applies/resolves required answers and conflict decisions,
verifies the displayed box or supplied textual location, and approves. Failure
leaves the canonical analysis unchanged and shows one inline explanation.

Deleted records remain canonical but lose markers/actionable rows and exclusive
blockers. Shared requirements still apply to retained issues; applying shared
answers cannot resurrect deleted issues. Pending protections no longer block
review. Generation confirms the displayed unaffected preservation summary,
excluding protections that overlap approved changes. Both written outputs include:
“Preserve all artwork elements not explicitly identified for modification in this brief.”

Marker investigation: the saved real response contained issue 1 at the bottom of
page 1 and issue 2 on page 2. Width-only Fit could leave lower-page markers outside
the viewport. Fit now uses both viewport dimensions; all valid current-page markers
remain visible independently of selection. Page-specific markers remain on their
original pages. Unlocated issues stay unboxed/textual-only; supported addition
regions are labelled as proposed placement. No locations or packaging redesigns
are fabricated.

## Actual results

- `npm run check`, `npm run check:core`, `npm run check:deliverables`, and
  `npm run build`: passed.
- `npm run check:s7`: complete deterministic ordinary and edge-case browser flows
  passed, including successful generation and all three downloaded PDFs.
- `npm run check:s7 -- --live`: passed. One real Gemini call using the existing
  `gemini-3.5-flash-lite` returned four issues in 5,398 ms from matching synthetic
  packaging artwork and email. No other live provider request was made.
- Test A: uploaded PDF, analyzed, verified visible numbered markers and alignment,
  selected by marker, used Previous/Next, approved without a comment, approved with
  a comment, deleted issue 3, verified automatic advancement and completed review.
  Generate designer brief was enabled and clicked. Both deliverables appeared.
  All three PDFs downloaded, parsed and rendered using PDF.js. The artwork and brief
  were visually inspected: stable numbers 01/02/04 matched, deleted 03 was absent,
  comments were preserved and the original artwork was unchanged. Original download
  SHA-256 matched the source.
- Test B: explicit fixtures verified missing/mismatched artwork without a fabricated
  marker, deletion clearing exclusive question/conflict blockers, retained shared
  requirements, rejection of insufficient answers, atomic answer/conflict resolution
  through Approve, and meaningful inline textual location. Generate was successfully
  clicked; both deliverables and all three inspected PDFs were produced. Textual-only
  instructions were disclosed without invented visual markers. Reviewed decisions
  remained revisitable. No browser exceptions occurred.

Current tests are in `experiments/check-final-flow.mjs`; `check-s7.mjs` delegates to
it. Earlier list-based test selectors are retired. Explicit fixtures exist only in
Playwright; production still uses the real service and one workspace controller.
Responses, screenshots and PDFs stay in ignored `artifacts/final-flow/`.

No known completion blocker remains. Existing limits are session-only state,
processed previews in artwork PDFs, PDF font glyph coverage, and human judgment
of AI interpretation and free-form answers. No dependencies, credentials, model
configuration, paid service, persistence or deployment were added. The original
file remains available unchanged. The local app is restarted from the latest
production build at http://127.0.0.1:3000.
