# PackManage frontend integration contract

S2 contracts with S3 services and S4–S6 annotation/review/export components; final visual design remains separate.
Canonical types and runtime schemas: [`lib/contracts.ts`](../lib/contracts.ts).

## Responsibility boundary

ChatGPT Work builds the visual frontend. Components receive controlled data and
callbacks; core modules own upload processing, API calls, revision decisions,
clarification application, approval checks, and PDF export. Keep local state only
for unsaved form drafts, open dialogs, zoom, and filters. Never duplicate the
canonical revision array or call Gemini from the browser.

S3 implements `/api/analyze` using the finalized contract below. Use `analyze`
from `lib/analysis-service.ts` for `WorkspaceServices.analyze`, and `prepareArtwork`
from `lib/artwork-service.ts` for browser preprocessing. The temporary page already
uses these services through `useWorkspace`. Do not implement a second backend.

## Screens and controlled components

| Screen/component | Inputs | Required callbacks |
| --- | --- | --- |
| Create screen / uploader | File name, selected page previews, total page count, upload state, limits | Upload file, select pages, change email, analyze |
| Artwork viewer | Selected `ArtworkPage`, that page's revisions, selected revision ID, annotation visibility | Select revision, select page, toggle annotations |
| Revision list/card | `Revision[]`, selected ID, filters | Select, accept, edit-and-approve, reject with note, reopen |
| Revision editor | Revision and local unsaved draft | Save draft, save-and-approve, cancel |
| Evidence panel | Original email, source references, clarification answers | Navigate to source line/question |
| Clarification panel | `Clarification[]`, linked revision IDs | Answer, apply targeted value, resolve after review, defer, reanalyze |
| Conflicts | Description, related revisions, resolution note | Resolve with nonempty explanation |
| Protected elements | `ProtectedElement[]` | Confirm or exclude |
| Summary | Derived direct/indirect, conflict, question, approved/pending/rejected counts | Optional filters |
| Finalization | Current blockers, finalized flag | Navigate to blocker, finalize |
| Package screen | Current analysis, selected page coverage, finalized flag, export state | Back to review, export draft, export approved |

Three screens may be states of one page. Use the exported `WorkspaceView`,
`WorkspaceActions`, and `FrontendProps` from `lib/frontend.ts` as the root props.
The headless `useWorkspace(services)` controller supplies them. Processing and
analysis services, reusable review controls, and complete S6 package export are
available. S7 connects the supplied visual frontend.

## API

`POST /api/analyze`, JSON. Total serialized request must be below 4,000,000 bytes.
Do not include `originalFile`, `previewUrl`, canvas objects, or API keys.

```ts
interface AnalyzeRequest {
  email: string; // Original pasted email
  totalPages: number;
  pages: {
    pageNumber: number; // Original document number, starting at 1
    width: number;
    height: number;
    mimeType: "image/jpeg" | "image/png";
    base64: string; // Raw base64, no data URL prefix
    extractedText: string;
  }[]; // 1–4 explicitly selected pages
  answers: {
    id: string;
    questionId: string;
    question: string; // Include context for the stateless backend
    answer: string;
  }[];
}

type AnalyzeResponse =
  | { success: true; analysis: Analysis; model: string; elapsedMs: number }
  | { success: false; error: { code: string; message: string; retryable: boolean } };
```

`Analysis`, `Revision`, `Clarification`, `ArtworkLocation`, `SourceReference`,
`ProtectedElement`, and `Conflict` are exported from `lib/contracts.ts`.
Use type imports, not independently copied interfaces.

- Revision kind is direct/indirect; conflicts are separate linked records.
- All AI revisions initially pending; AI boxes initially unverified.
- Sources identify an original nonempty email line (`L1`, `L2`, …) or a question
  answer (`Q1`, …). Exact quotes must come from the referenced text.
- Each independently reviewable occurrence has a separate revision ID.
- Questions have explicit replacement targets; do not copy an answer to every
  affected revision. A recorded answer does not automatically resolve or approve it.
- Reanalysis replaces proposals and resets decisions; preserve current work on failure.

HTTP statuses: 200 success; 400 invalid input; 413 oversized request; 422 unprocessable
input; 429 quota; 502 provider/invalid output; 503 configuration/provider unavailable;
504 timeout. Display a safe generic error if a platform response is not JSON.

## Required behavior and state

`create → analyzing → review → package`. Loading flags are separate for upload,
analysis, and export. Analysis failure returns to the previous screen with inputs
and review decisions intact. Buttons show real phases, not invented percentages.

- Changing artwork or email clears stale analysis and finalization.
- Selecting a revision switches to its artwork page when that page is loaded;
  otherwise keep the current page and show the textual location. Selecting its box selects the card.
- Accept and edit-and-approve run core validation. Incomplete edits remain pending.
- Reject requires an explanation; show rejected decisions separately from instructions.
- Applying a clarification reopens its affected revisions for fresh review.
- Deferring a blocking question leaves it blocking.
- Location confirmation requires a box or adequate page-specific description.
- Every material review edit clears the finalized flag.
- Finalize is an explicit human action and shows all current blockers.
- Draft export remains available with unresolved items. Approved export requires
  a successful finalization check and the explicit finalized flag.

Display errors for unsupported/large/corrupt files, empty email, no selected pages,
oversized request, provider quota/timeout/unavailability, invalid AI output,
unverified locations, missing replacement values, and PDF export failure.
Never erase inputs on error. Session state is memory-only; warn before resetting work.

## Annotation rendering

Boxes are `[ymin, xmin, ymax, xmax]`, 0–1000, top-left origin on the complete,
oriented page. No letterboxing offsets belong inside the coordinates.

Render image and SVG in the same aspect-ratio container. Either use a normalized
SVG viewBox or convert using `x=xmin/1000*width`, `y=ymin/1000*height` and equivalent
width/height differences. Preserve original page numbers for selected subsets.
Show unverified locations with a warning/dashed stroke. Null boxes get a textual
location state. Hide rejected annotations by default. Use stable revision IDs for
markers and provide a keyboard-accessible revision list. Never alter the artwork.

## Export integration

The export service receives artwork, analysis, and mode (`draft`/`approved`), not
a screenshot of the UI. Freeze controls while export is running. The final PDF
contains annotated selected pages; the required ID / Element / Current Value /
New Value / Location / Reason / Source table; confirmed protected instructions;
dependencies; and approval status. Always disclose selected and excluded pages.
Rejected revisions are not approved instructions. Drafts label unresolved items.
Reuse the original uploaded file for original-file download and keep it unchanged.

The production package service is `lib/export-service.ts`; the historical S1
exporter is no longer connected to the application.
Development fixtures may be used for visual work, but must never become production
AI fallback results. No database, authentication, audit history, or final artwork editing.

## S4 reusable annotation components

All components are client components in `components/artwork/`. They use existing
contract types and controlled workspace selection. No API or schema changes.

| Component / exported props | Inputs | Callbacks |
| --- | --- | --- |
| `ArtworkViewer.tsx` / `ArtworkViewerProps` | `artwork: ArtworkDocument`, `revisions: readonly Revision[]`, `markerNumbers: MarkerNumbers`, `selectedPageNumber: number`, `selectedRevisionId: string \| null`, `showAnnotations: boolean`, optional `disabled`, `className` | `onSelectRevision(id)`, `onSelectPage(originalPageNumber)`, `onToggleAnnotations()` |
| `AnnotationOverlay.tsx` / `AnnotationOverlayProps` | `page: ArtworkPage`, revisions, markerNumbers, selectedRevisionId, optional disabled | `onSelectRevision(id)` |
| `RevisionList.tsx` / `RevisionListProps` | revisions, markerNumbers, selectedRevisionId, optional disabled | `onSelectRevision(id)` |
| `LocationReview.tsx` / `LocationReviewProps` | `revision: Revision \| null`, `pages: readonly ArtworkPage[]`, optional disabled | `onVerify: WorkspaceActions["verifyLocation"]`, `onFlag: WorkspaceActions["flagLocation"]` |

The viewer includes its toolbar, selected-page navigation, and overlay. Zoom is
50–300% in 25% steps, with Fit to width, scrolling, and annotation visibility.
Cards and SVG markers support keyboard selection and scroll into view where practical.

### Controller wiring example

Use the existing `useWorkspace(services)` once at the application root. The visual
workspace can receive its resulting `FrontendProps`:

```tsx
import type { FrontendProps } from "../lib/frontend";
import { numberRevisions } from "../lib/artwork/annotations";
import { ArtworkViewer } from "../components/artwork/ArtworkViewer";
import { RevisionList } from "../components/artwork/RevisionList";
import { LocationReview } from "../components/artwork/LocationReview";

export function ReviewWorkspace({ view, actions }: FrontendProps) {
  if (!view.artwork) return null;
  const revisions = view.analysis?.revisions ?? [];
  // Build BEFORE applying any page, kind, status, or search filters.
  const markerNumbers = numberRevisions(revisions);
  const selected = revisions.find(r => r.id === view.selectedRevisionId) ?? null;
  const disabled = view.isUploading || view.isAnalyzing || view.isExporting;
  return <>
    <ArtworkViewer artwork={view.artwork} revisions={revisions}
      markerNumbers={markerNumbers} selectedPageNumber={view.selectedPageNumber}
      selectedRevisionId={view.selectedRevisionId} showAnnotations={view.showAnnotations}
      onSelectRevision={actions.selectRevision} onSelectPage={actions.selectPage}
      onToggleAnnotations={actions.toggleAnnotations} disabled={disabled} />
    <RevisionList revisions={revisions} markerNumbers={markerNumbers}
      selectedRevisionId={view.selectedRevisionId}
      onSelectRevision={actions.selectRevision} disabled={disabled} />
    <LocationReview revision={selected} pages={view.artwork.pages}
      onVerify={actions.verifyLocation} onFlag={actions.flagLocation} disabled={disabled} />
  </>;
}
```

`app/page.tsx` demonstrates this wiring with the real processing and analysis
services. Its review controls use the reusable S5 components and existing workspace actions.
Replace that page's layout during S7 without duplicating the controller.

### Shared numbering and geometry

`lib/artwork/annotations.ts` exports `MarkerNumbers`, `numberRevisions`,
`pageAnnotations`, and `toRectangle`. Numbering is revision ID → 1-based position
in the **complete canonical analysis revision array**. Preserve that array's order;
filter copies only. Hidden/rejected/null-box revisions keep their numbers, so gaps
are expected. Numbers last for that analysis; reanalysis creates a new proposal set.
S6 must call the same helper on the full array before filtering export instructions.

`pageAnnotations` returns valid nonrejected boxes for the original page number.
`toRectangle` applies the normalized coordinate formula above. The SVG uses the
page's actual width/height as its viewBox and shares the preview's exact container.
Outlines remain legible with non-scaling strokes; markers stay 28 screen pixels
across using the rendered SVG width. Zoom resizes that shared container.

### Verification and fallback behavior

- Dashed boxes are unverified; solid boxes are matched/user verified. Selection
  adds a highlight. Rendering never verifies an AI proposal automatically.
- Confirm box calls `verifyLocation(id, pageNumber)` only for a valid box on a
  loaded page. Flag calls `flagLocation(id)`, reopens the revision as pending,
  and returns its location to unverified. Both clear workspace finalization.
- Textual verification calls `verifyLocation(id, pageNumber, description)` with
  an explicitly chosen loaded page and nonempty description. It clears the old
  box, records user verification, and leaves the revision pending for review.
  The human must judge whether the description is adequate for a designer.
- Null/invalid boxes, missing pages, and rejected proposals remain in the list.
  Selecting an unavailable page leaves the current loaded page visible and shows
  a warning. No location is invented or additional page silently analyzed.
- Missing dimensions/URLs and image loading failures show a recoverable preview
  message. Retry does not erase proposals or decisions.

Limits: no box drawing/resizing, automatic overlap avoidance, or final visual
styling. Overlapping proposals remain accessible through the revision list. State
is session-only. S6 now reuses the numbering and geometry helpers for PDF export.

## S5 reusable human review components

All files below are client components under `components/review/`. Import their
exported `*Props` interfaces; types come from the existing contracts/frontend
modules. Components own only unsaved form drafts. Pass `disabled` while upload,
analysis, or export is running. No new backend, schema, or AI operation is required.

| Component | Props and callbacks |
| --- | --- |
| `RevisionReview` | `revision: Revision \| null`, optional stable `number`, `analysis: Analysis`, `actions: Pick<WorkspaceActions, "acceptRevision" \| "saveRevision" \| "rejectRevision" \| "reopenRevision">`, optional `disabled` |
| `RevisionEditor` (same file) | `revision`, `onSave: WorkspaceActions["saveRevision"]`, optional `disabled` |
| `EvidencePanel` | Original `email`, selected `revision: Revision \| null`, `clarifications: readonly Clarification[]` |
| `ClarificationPanel` | `clarifications`, `actions` containing answerQuestion/applyAnswer/resolveQuestion/deferQuestion/selectRevision/analyze, optional `disabled` |
| `ConflictPanel` | `conflicts`, `onResolve: WorkspaceActions["resolveConflict"]`, `onSelectRevision`, optional `disabled` |
| `ProtectedElementsPanel` | `elements: readonly ProtectedElement[]`, `onReview: WorkspaceActions["reviewProtection"]`, optional `disabled` |
| `ReviewSummary` | `summary: ReviewSummary \| null` from `view.summary` |
| `FinalizationPanel` | `view` containing blockers/finalized/screen, `actions` containing finalize/openPackage/backToReview/selectRevision, optional `disabled` |

Use these beside the S4 viewer/list/location controls. With `view` and `actions`
from the single existing `useWorkspace(services)` controller:

```tsx
const revisions = view.analysis?.revisions ?? [];
const selected = revisions.find(r => r.id === view.selectedRevisionId) ?? null;
const numbers = numberRevisions(revisions);
const busy = view.isUploading || view.isAnalyzing || view.isExporting;
// Render when view.analysis exists:
<RevisionReview key={selected?.id ?? "none"} revision={selected}
  number={selected ? numbers[selected.id] : undefined}
  analysis={view.analysis!} actions={actions} disabled={busy} />
<EvidencePanel email={view.email} revision={selected}
  clarifications={view.analysis!.clarifications} />
<ClarificationPanel clarifications={view.analysis!.clarifications}
  actions={actions} disabled={busy} />
<ConflictPanel conflicts={view.analysis!.conflicts}
  onResolve={actions.resolveConflict} onSelectRevision={actions.selectRevision} disabled={busy} />
<ProtectedElementsPanel elements={view.analysis!.protectedElements}
  onReview={actions.reviewProtection} disabled={busy} />
<ReviewSummary summary={view.summary} />
<FinalizationPanel view={view} actions={actions} disabled={busy} />
```

Render the revision inspector with the selected revision ID as its React key so
unsaved rejection/editor drafts do not leak between revisions. The editor resets
its draft after a saved canonical instruction changes. Full working imports and
wiring are in `app/page.tsx`.

### Review lifecycle and evidence

Accept and save-and-approve validate required values, instruction, verified
location, linked blocking questions, and conflicts. Save without approval remains
pending. Save-and-approve uses `edited`; human edits receive a nonempty review
note (default `Human edited instruction.`), including when later accepted. Existing
AI reason/evidence and source quotations are preserved. Rejection requires a note;
reopening retains the instruction and returns to pending. Removing an element needs
no replacement. A `review` operation needs an actionable instruction and a human
review note documenting the check or nonblocking dependency; it needs no invented
replacement. The human remains responsible for judging adequacy.

The evidence panel displays artwork evidence, direct/inferred classification,
exact source quotes, original numbered email lines, and supplied answers. Source
links use `source-L1` / `source-<questionId>` anchors. Blocker links use
`review-<entityId>` and select related revisions through the existing controller.

Clarification sequence:

1. Record the answer; this does not approve or resolve anything.
2. Apply it only to declared `targets` (`newValue` or `instruction`). Preserve an
   answer source with the exact value and question ID; reopen affected revisions.
3. Inspect the resulting instruction, then explicitly resolve. For targeted
   answers, resolution checks that those fields contain the recorded answer.
4. Review and approve affected revisions separately.

Changing an answer removes its stale applied source reference until applied again.
The old instruction remains pending for review. Defer preserves the answer but
leaves a blocking question unresolved. Questions without local targets require
manual assessment or explicit reanalysis. No accept/edit/question action calls AI.

Conflicts require a nonempty resolution explanation and reopen their linked
revisions. Dependencies remain separate and do not become conflicts automatically.
Protection decisions preserve element, reason, and location; only `confirmed`
items are preservation instructions, while `excluded` decisions remain inspectable.

Successful explicit reanalysis replaces proposals and resets all revision,
location, conflict, protection, and question-resolution decisions. Nonempty recorded
answers, including deferred answers, travel in the existing request contract;
returned matching answer records remain inspectable but require fresh resolution.
Artwork and email remain. Failure preserves the complete prior review. The UI
explains the reset before the reanalysis button is used.

### Finalization and S6 consumption

`view.summary` and `view.blockers` are derived, never duplicate local state.
All pending decisions, incomplete approved instructions, unverified approved
locations, unresolved blocking questions/conflicts, and pending protection
choices block finalization. Deferred blocking questions remain blockers even if
linked revisions are rejected. `actions.finalize()` validates again and sets
`finalized` only on success; any material review action clears it. Selection,
zoom, visibility, and navigation do not invalidate approval.

`actions.openPackage()` permits draft preparation while blockers remain. It does
not approve anything. The finalization panel shows draft/approved preparation
state; S5 provides no final PDF implementation.

S6 implements `WorkspaceServices.exportPackage({ artwork, analysis, mode })` in
`lib/export-service.ts`. Invoke it via `actions.exportPackage(mode)`. The controller guards approved
export with both explicit finalization and a fresh `finalizationBlockers` check.
Freeze review controls during export. Use `isApproved` and other existing helpers
from `lib/workspace.ts`; approved instructions exclude rejected proposals. Take
confirmed protections, recorded resolutions, dependencies, sources and verified
locations directly from the supplied analysis. Compute marker numbers from the
full revision array before filtering, using the S4 helper. Preserve original
selected-page coverage. No copied approval logic or second review state is needed.

Limits: session-only memory, no audit history or collaboration, no semantic
validation of a manager's instruction/answer/resolution beyond the basic rules.
S6 supplies draft and approved multi-page PDF export. Final design integration
remains S7.

## S6 production designer package export

`lib/export-service.ts` exports:

- `exportDesignerPackage: WorkspaceServices["exportPackage"]` — loads the bundled
  font and PDF generator on demand, builds the complete PDF, and starts download.
- `downloadOriginalArtwork(artwork: ArtworkDocument): void` — downloads the existing
  `originalFile` object unchanged, using its original filename (path/control
  characters sanitized). It does not reconstruct artwork from previews.

Keep the existing interface and approval boundary:

```tsx
import { analyze } from "../lib/analysis-service";
import { prepareArtwork } from "../lib/artwork-service";
import { exportDesignerPackage } from "../lib/export-service";
import { useWorkspace } from "../hooks/useWorkspace";
import { PackagePanel } from "../components/package/PackagePanel";

const services = {
  processArtwork: prepareArtwork,
  analyze,
  exportPackage: exportDesignerPackage,
};
function Workspace() {
  const workspace = useWorkspace(services);
  return <PackagePanel {...workspace} />;
}
```

Use the single controller already mounted in the application; the example shows
root wiring, not an additional controller to mount beside the review workspace.
Invoke `actions.exportPackage("draft")` or `actions.exportPackage("approved")`.
The controller owns explicit finalization checks, fresh review validation,
`isExporting`, error messages, and an immediate ref guard against duplicate exports.
Do not invoke the export service directly to bypass that boundary: the service
interface intentionally does not receive the workspace's `finalized` flag.
The generator defensively reuses `finalizationBlockers` for approved content.
Failures retain artwork, analysis, decisions and finalization for correction/retry.

### Reusable package components

All exports are in `components/package/PackagePanel.tsx`:

| Component / exported interface | Props |
| --- | --- |
| `PackagePanel` / existing `FrontendProps` | Canonical `view`, `actions`; composes summary, controls, brief preview and confirmed protection summary |
| `PackageSummary` / `PackageSummaryProps` | `artwork: ArtworkDocument`, `analysis: Analysis`, `finalized: boolean` |
| `RevisionBriefPreview` / `RevisionBriefPreviewProps` | `analysis: Analysis`, `mode: "draft" \| "approved"`; uses the same row formatter as the PDF |
| `ExportControls` / `ExportControlsProps` | `artwork`, `finalized`, `hasBlockers`, `isExporting`, `onExport: WorkspaceActions["exportPackage"]`, optional `disabled` |

Reuse the existing controlled S4 `ArtworkViewer` alongside this panel for the
annotated artwork preview. The temporary page already does so; no second viewer
or competing selection state is introduced. Confirmed protection instructions
are previewed separately; existing S5 panels retain all decisions for review.

### PDF generation and contents

`lib/export/designer-pdf.ts` exports `createDesignerPdf(input, fontBase64): Blob`.
`PackageInput` (`artwork`, `analysis`, `mode`) and shared formatters are in
`lib/export/package-data.ts`. Normal application code should use the service.

The client generates a jsPDF document with AutoTable wrapping, repeat headers,
pagination, 9pt body text, margins and page/status footers. Artwork pages use A4
portrait/landscape according to preview dimensions; the image keeps its aspect
ratio. Boxes and numbered markers are vector overlays, generated directly from
processed artwork and normalized coordinates, without application screenshots.
Other sections use landscape A4 for readable wide tables.

Contents: product/status and original-file coverage; every selected artwork page;
mandatory revision fields plus actionable instruction, operation and review status;
confirmed `DO NOT CHANGE` instructions; authorized dependencies; outstanding
questions/conflicts and review information; resolved notes; separately labelled
rejected proposals for context. Rejected proposals are never annotations or
executable rows. Excluded preservation decisions are never mandatory instructions.

Drafts label the entire package `DRAFT — NOT APPROVED`, include pending proposals
with explicit status, and disclose missing values, unverified locations, blocking
questions/conflicts and pending preservation choices. Approved export requires
explicit finalization and fresh validation; only accepted/edited instructions
are annotated and included in the brief. Nonblocking unresolved information stays
labelled as outstanding information. All analyzed original page numbers and all
excluded pages are disclosed; excluded pages are not claimed to be analyzed.

Marker numbers call `numberRevisions(analysis.revisions)` **before filtering**.
PDF labels pad the same numbers (`1` → `01`). Null boxes keep their number and
textual location in the brief, with no invented marker. Approved revisions must
refer to selected pages. Exact email/answer identifiers and quotes are retained.
Authorized removal rows explicitly say removal needs no replacement, preserve the
full instruction, and list future replacement delivery as a separate dependency.

Filenames use `PackManage-<sanitized-product>-Draft.pdf` / `...-Approved.pdf`.
Original downloads use the original File, separately from the annotated PDF.
A successful download is initiated by the browser; no server storage is involved.

### Limits

Artwork uses the existing processed previews (currently longest edge up to 1800
pixels), not the vector source PDF. It is a revision handoff, not print-ready
replacement artwork; the separate original download preserves source fidelity.

The bundled Noto Sans regular font is distributed under the included SIL OFL
license in `public/fonts/OFL.txt`. Supported Latin, Greek, Cyrillic and common
punctuation were verified. Every generated text cell is checked against font
glyphs; unsupported characters (including emoji/CJK not covered by this font)
stop export with an actionable error rather than silently dropping source text.
Arbitrary scripts/complex shaping require future font support. No new library,
AI call, persistence, final visual styling, or deployment is included in S6.

## S7 approved frontend activation

`app/page.tsx` now exports `frontend/integration/PackManageApp.tsx`, which owns the
single `useWorkspace(services)` invocation. The temporary feasibility page has
been removed. Approved React components use the existing contract without any
backend/type changes. `frontend/reference/approved-index.html` remains an inert
visual reference and is never imported or served as an application route.

The approved stylesheet is unchanged. The input footer adds a matching Return to
review control when existing analysis is available, so returning to unchanged
inputs does not require another AI request. An unapplied PDF page selection disables
analysis until loaded. Explicit accessible names keep populated textarea labels
stable. Everything else follows the approved package's integration adaptations,
including original artwork in place of illustrations and canonical location controls.

Use `npm run check:core` for the existing pure contract/review/normalization/export
checks and `npm run check:s7 -- --live` for the current browser flow. Earlier browser
commands now target the S7 smoke because their original selectors belonged to the
retired feasibility page. See `experiments/S7-results.md` for measured results.

### Final acceptance interaction corrections

The Questions UI now composes `answerQuestion` and `applyAnswer` into Submit
answer, with Answer later calling `deferQuestion`. After submission it shows
canonical affected values/instructions and a separate Confirm answer & resolve
action. This never approves revisions. Questions without targets explicitly
require manual review. Common acknowledgement-only responses are rejected for
specific-value questions by the existing review engine.

Review actions are labelled Preview draft and Approve & generate brief; blocker
links lead with human-readable descriptions and keep stable IDs secondarily.
Provider-only artwork-match fields are normalized away before the canonical
analysis reaches the controller. See `experiments/acceptance-fixes-results.md`
for the weight/missing-claim regressions and live verification.

## Current final UX and designer output contract

The review now uses numbered issue cards with comments, inline questions/conflicts,
Approve/Remove and secondary instruction editing. `commentRevision(id, comment)`
uses canonical `reviewNote` and returns the issue to pending.
`acceptRevision(id, true)` explicitly confirms a usable displayed box on a selected
page and approves atomically; it cannot confirm missing/flagged boxes. Flag clears
an unreliable box. Textual verification rejects placeholder locations.
`reviewProtection(id, status, updates?)` supports explicit preservation edits;
`confirmProtections()` explicitly confirms remaining pending elements only.
Generate designer brief calls existing finalization and transitions to handoff;
all genuine blockers plus the requirement for at least one approved issue apply.

`actions.exportPackage(mode, content?)` and the existing service accept optional
`content: "complete" | "artwork" | "brief"`, defaulting to complete. All approved
variants retain explicit finalization and fresh blocker checks. S6 uses the same
revision rows/number map in every output. `revisionRows` now includes a ninth,
dedicated Brand manager comments field. `packageDependencies` filters dependencies
linked only to removed issues from approved outputs. Selected pages, original
bytes, canonical instructions/sources and confirmed protection changes are retained.

Handoff presents both deliverables and provides Download complete revision package
PDF (primary), Download annotated artwork PDF, and Download written designer brief
PDF. See `experiments/final-ux-deliverables-results.md` for measured verification.

## Final single-issue UX correction (current)

The manager reviews exactly one issue at a time. `actions.reviewIssue(id,
"approve" | "delete", comment, location?)` executes one immutable transaction
against current controller state, then selects the next pending issue. It composes
existing answer, review and location rules; errors do not partially apply changes.
No separate comment save, clarification resolution, protection confirmation or
draft control is exposed in primary review. Previous/Next revisits every canonical
issue. Deleted-only blockers are ignored; shared retained requirements remain.

`generationAnalysis` prepares the displayed preservation summary; finalize validates
and stores that same analysis atomically. Default preservation is included in both
written outputs. `ArtworkCanvas` fits both dimensions so current-page markers,
including lower-page issues, remain visible. Original page numbering and full-list
issue numbering are preserved. See `experiments/final-completion-results.md` for
the successful live upload-to-three-PDF journey and deterministic edge cases.
