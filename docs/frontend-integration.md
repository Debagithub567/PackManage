# PackManage frontend integration contract

S2 contracts with S3 services and S4–S5 annotation/review components; final visual design remains separate.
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
analysis services and reusable review controls are available; S6 provides final package export and S7 connects
the supplied visual components. The current draft exporter remains a test adapter.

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

The S1 draft export is an experiment; the complete package implementation is S6.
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
is session-only. The final designer PDF and marker reuse in export belong to S6;
S4 does not replace the S1 draft exporter.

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

S6 should implement `WorkspaceServices.exportPackage({ artwork, analysis, mode })`
and invoke it via `actions.exportPackage(mode)`. The controller guards approved
export with both explicit finalization and a fresh `finalizationBlockers` check.
Freeze review controls during export. Use `isApproved` and other existing helpers
from `lib/workspace.ts`; approved instructions exclude rejected proposals. Take
confirmed protections, recorded resolutions, dependencies, sources and verified
locations directly from the supplied analysis. Compute marker numbers from the
full revision array before filtering, using the S4 helper. Preserve original
selected-page coverage. No copied approval logic or second review state is needed.

Limits: session-only memory, no audit history or collaboration, no semantic
validation of a manager's instruction/answer/resolution beyond the basic rules.
The existing S1 draft exporter is still a feasibility adapter; approved and full
multi-page PDF export are S6. Final design integration remains S7.
