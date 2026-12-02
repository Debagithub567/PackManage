# S6 — Designer package and PDF generation

## Implemented

The production client export service replaces the S1 application adapter. It uses
jsPDF/AutoTable, existing contracts, S4 numbering/geometry and S5 review validation.
A complete package contains product/status and original page coverage, all selected
annotated artwork pages, the mandatory revision table plus actionable instructions,
confirmed DO NOT CHANGE instructions, dependencies, outstanding review items,
resolutions, and separately labelled rejected proposals. Drafts distinguish pending
proposals; approved exports require explicit finalization through the controller.

Reusable package summary, shared brief preview, protection summary, download controls
and original-file download are connected to the temporary page. An immediate ref
guards duplicate export; loading and errors use existing workspace state. Original
File bytes are downloaded without reconstruction. A bundled SIL OFL Noto Sans font
preserves supported Unicode; absent glyphs produce an error rather than corruption.

## Actual functional results

`npm run check:s6` (local server required) passed using saved real S3 complete and
dynamic-conflict responses through browser-only network interception. It makes no
new Gemini calls. The original two-page PDF and matching saved response prove real
text/graphic annotation rendering. Explicit test copies add a third landscape page,
remap page 2 locations to original page 3, reject revision 02, verify revision 01
textually, add a targeted clarification and a long source quote. These are geometry,
review and pagination fixtures, not claimed fresh AI localization results.

Passed checks:

- Draft PDF includes original pages 1/2, pending proposals, blocking questions,
  missing values, unverified locations and pending preservation decisions.
- A separate conflict draft identifies unresolved blocking conflict and question.
- Approved download is disabled before finalization, including when blockers are
  cleared; successful finalization enables it. Editing afterward disables it again.
- Approved fixture includes selected original pages 1/3, discloses excluded page 2,
  and preserves portrait/landscape aspect ratios.
- Artwork marker 03 matches brief revision 03; rejected revision 02 is absent from
  artwork/actionable rows, and verified textual-only revision 01 gets no marker.
- Full removal instruction leaves the barcode area blank and records future barcode
  delivery as a separate dependency. Confirmed ORCHARD protection is included;
  excluded peach preservation is absent from the DO NOT CHANGE section.
- Exact email reference/quotes and clarification Q-S6 answer appear in the brief.
  The long source spans repeated table headers; both start/end and final answer
  source remain. All extracted text bounds stay inside the page margins.
- Latin accents, em dash, Greek and Cyrillic survive PDF text extraction. Emoji
  triggers a meaningful failure with review state preserved and subsequent retry.
- JPEG and PNG uploads both produce downloadable artwork PDFs using the same path.
- Loading disables duplicate controls. Original-file SHA-256 matches the uploaded
  three-page PDF. No export/render/review operation triggers an extra analysis call.
- Existing contract/review checks, TypeScript, and production build pass.

Generated local artifacts (ignored by Git):

- `artifacts/s6/PackManage-Draft.pdf` — actual S3 response, 11 pages.
- `artifacts/s6/PackManage-Approved.pdf` — explicit reviewed/pagination fixture,
  14 pages including a deliberately long source across table pages.
- `artifacts/s6/PackManage-Conflict-Draft.pdf` — unresolved conflict fixture.
- `artifacts/s6/image-jpg-draft.pdf`, `image-png-draft.pdf`.
- `artifacts/s6/original-download.pdf`, `results.json` and rendered PDF page PNGs.

Actual PDF pages were rendered with PDF.js and inspected: text/graphic boxes align
on original S3 artwork; body text and headers are readable; long rows continue
without clipping; artwork is undistorted; confirmed protections and dependencies
remain separate sections. The revision ID column was widened after the first
inspection to keep its header readable.

Run checks with existing ignored S3 response/input artifacts and installed cached
Chromium; `S1_CHROMIUM_PATH` / `S1_BASE_URL` override defaults. The browser check
saves a processed artwork image for the offline engine check; no S1 rerun needed.

## Limits and remaining work

No critical S6 blockers. Artwork is rasterized from existing processed previews
(up to 1800 pixels on the longest edge), not a vector reproduction for production
printing. Original downloads preserve source fidelity. Font coverage is checked;
unsupported scripts/emoji require future font support. Long source rows can span
several pages with repeated headers. Browser download completion is browser-owned.

No AI engine changes, paid services, storage, final frontend integration, deployment
or demo preparation. S7 connects the separately designed frontend to the documented
viewer/review/package components and services. Interfaces and example wiring are
in `docs/frontend-integration.md`.
