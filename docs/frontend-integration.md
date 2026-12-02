# PackManage frontend integration contract

Final S2 handoff — simple React/TypeScript components, no final visual design prescribed.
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
analysis services are available; S6 provides final package export and S7 connects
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
- Selecting a revision switches to its artwork page; selecting its box selects the card.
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
