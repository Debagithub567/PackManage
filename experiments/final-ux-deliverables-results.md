# Final UX and designer deliverables

Verified 2 December 2026. Implements the attached Final UX Simplification and
mandatory synchronized designer deliverables. No deployment performed.

## Review workflow

- Existing artwork remains on the left with numbered issues on the right.
  Source-backed questions and conflicts are inline in their associated issues;
  optional filters replace required tab navigation. Unassociated questions and
  conflicts remain accessible below the issues.
- Add comment saves to the canonical review note and leaves the issue pending.
  Approve also saves a changed comment, so no extra save is required before
  explicit approval. Remove calls rejection with a manager/removal note; it never
  deletes the record. Reopen remains available. Instruction editing is secondary.
- Approve explicitly confirms a usable displayed box on a selected page and the
  instruction through one controller operation. Genuine question/conflict/value
  blockers still prevent approval. Flagging an incorrect location clears its box
  so it cannot be automatically reconfirmed. Missing/flagged locations require
  meaningful page-specific textual verification; “Not located” and placeholder
  descriptions are rejected. Textual verification never invents a box.
- The DO NOT CHANGE section allows modification/exclusion and explicit bulk
  confirmation of remaining pending elements. Modifications return to pending;
  excluded elements are not silently reconfirmed.
- Generate designer brief requires all issues reviewed, at least one approved
  actionable issue, verified approved locations, resolved blocking questions and
  conflicts, and confirmed/excluded protection decisions. The controller checks
  again, finalizes and opens handoff with annotations visible. Draft preview stays
  secondary. Human-readable, clickable blockers show only a short initial list.
- Pending/approved markers use subtle differences within the existing palette;
  removed issues disappear from overlays. Full canonical numbering is retained,
  including numbering gaps. On-screen and PDF numbers use the same two digits.

## Synchronized deliverables

The handoff shows both Annotated artwork — WHERE to change and Written designer
brief — WHAT to change, using canonical reviewed data. Both use the same full-list
number map and selected original page numbers.

The existing S6 exporter now accepts optional content selection:

- `complete` (default): annotated selected artwork plus the written brief.
- `artwork`: annotated selected artwork, coverage/legend and textual-only issue
  disclosure; no written brief pages.
- `brief`: written instructions, coverage, DO NOT CHANGE, relevant dependencies,
  outstanding information and resolutions; no artwork pages.

The three downloads use the existing controller's explicit-finalization,
blocker, loading/error and duplicate-download safeguards. The complete revision
package is the primary handoff action. Separate filenames identify annotated
artwork and designer brief. Draft and unchanged-original downloads are retained.

Written outputs include issue number, element, current/new value, actionable
instruction, page/location, reason, exact email/answer sources and a dedicated
Brand manager comments column. Confirmed modified protections are preserved.
Dependencies linked exclusively to removed issues are omitted from approved
outputs; shared/global relevant dependencies remain. Rejected issues are excluded
from approved artwork and brief pages; draft context remains labelled separately.
No box or marker is fabricated for textual-only/unlocated issues. PDF markers
were enlarged for readability. The original source File is never modified.

## Actual verification

- `npm run check`: passed.
- `npm run check:core`: passed existing contract, review, normalization and PDF
  engine checks, plus zero-approved and placeholder-location regressions.
- `npm run check:deliverables`: passed all three S6 output variants. Explicit
  test decisions verify selected original pages 1/3, stable markers 01/03,
  rejected 02 omitted, textual-only 04 without a fabricated marker, approved
  instructions, manager comments, exact email/answer quotes, modified confirmed
  protections, excluded protections, relevant dependencies, and approval/page
  safeguards for every output. Artwork and brief pages were independently rendered
  with PDF.js and visually inspected; the brief's fields and comments are legible.
- `npm run build`: passed production compilation, TypeScript and route generation.
- `npm run check:s7`: passed using the saved real S3 conflict response (3 issues,
  1 conflict, 2 protections). The updated flow verifies inline conflict resolution,
  comments, approval/removal/reopen, protection edits/bulk confirmation, finalization,
  both handoff panels and all three actual PDF downloads.
- `S7_ANALYSIS_FILE=artifacts/s7/live-analysis.json npm run check:s7`: passed with
  recorded real Gemini data (9 issues, 4 questions, 1 protection), exercising
  inline submission/confirmation, acknowledgement rejection, separate approval,
  comment saving, location safeguards and all three actual PDF downloads.
- Browser checks also retained synchronized selection/geometry, zoom/pages,
  upload/error recovery, PDF/PNG/JPEG inputs, byte-identical original download
  SHA-256, failed-reanalysis preservation, mobile handoff viewport fit and approval
  invalidation after material changes. No browser exceptions or implicit AI calls.

The browser analysis responses were replayed only inside Playwright. This stage
changed no Gemini prompt, model or credentials and made no additional real Gemini
request. Production has no replay/demo path. Artifacts stay under ignored
`artifacts/s7/` and `artifacts/deliverables/`.

## Limits and readiness

No known blocker remains for recording and deployment preparation. The approved
landing, dark/silver styling, glossy buttons, responsive shell and core services
are preserved; only requested review interactions and output controls changed.
No dependencies, database, authentication, redesign engine or paid services added.

Existing limits remain: session-only memory, up to four analyzed pages, raster
processed previews in exported artwork PDFs, PDF font glyph coverage, and human
judgment of AI interpretation/free-form answers and location adequacy. The separate
original download preserves the uploaded source bytes. This produces designer
revision instructions and overlays, never regenerated packaging artwork.

The built app is running locally at http://127.0.0.1:3000. To restart the built
application use `npm run start`; for development use `npm run dev` after stopping
the current server on that port.
