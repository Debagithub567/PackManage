# PackManage frontend integration

## Baseline and scope

Inspected Debagithub567/PackManage main at
d2948a871716d4615d717ca99dbf0299a289b5e2 on 2 December 2026.
The authoritative interfaces are docs/frontend-integration.md, lib/contracts.ts
and lib/frontend.ts. This package supplies the completed visual layer and a
fully typed service wiring entry point. The existing repository supplies all
processing, analysis, review state, validation, annotation geometry and PDF logic.

The four approved screens, glossy controls, typography stack, hero, gradients,
surfaces and responsive CSS are included. The hero contains a static editorial
example that explains the product. It is never an analysis result.

## Placement and activation

Extract the ZIP and copy frontend/ into the repository root, beside app/, lib/,
hooks/ and components/. Keep this directory depth because relative imports target
the existing repository modules.

Replace app/page.tsx with the following entry point.

```tsx
export { default } from "../frontend/integration/PackManageApp";
```

Keep app/layout.tsx and its html/body shell. Update its metadata title from the
temporary feasibility title to PackManage. The CSS is imported by
frontend/PackManageFrontend.tsx and includes the approved page defaults. If the
host later adds global styles, check cascade order against this stylesheet.

PackManageApp owns the single existing useWorkspace(services) invocation.
Alternatively, if the host already mounts that controller elsewhere, render
<PackManageFrontend view={view} actions={actions}/> there and omit PackManageApp.
Mount one controller for the application.

Run from the repository root:

```sh
npm ci
npm run check
npm run build
npm run dev
```

The install command restores existing dependencies and generates the PDF worker.
Keep public/fonts/NotoSans-Regular.ttf, its OFL.txt license and the generated
public/pdf.worker.min.mjs. Preserve server environment configuration from the
existing .env.example. Configure Gemini credentials on the server.

## File structure

| File                                   | Responsibility                                                          |
| -------------------------------------- | ----------------------------------------------------------------------- |
| PackManageFrontend.tsx                 | Controlled shell, landing/input navigation, reset dialog, global errors |
| integration/PackManageApp.tsx          | Existing controller and real service wiring                             |
| components/landing/Landing.tsx         | Approved hero, single CTA and feature section                           |
| components/create/CreateWorkspace.tsx  | Upload, preview, PDF page selection and email input                     |
| components/shared/ArtworkCanvas.tsx    | Zoom and page controls around the existing AnnotationOverlay            |
| components/shared/UI.tsx               | Icons, badges, loading state and native accessible dialog               |
| components/review/ReviewWorkspace.tsx  | Inspector tabs, filters, summary, source evidence and finalization      |
| components/review/RevisionCard.tsx     | Expandable instructions and edit/reject dialogs                         |
| components/review/ReviewPanels.tsx     | Questions, conflicts and protection decisions                           |
| components/package/DesignerHandoff.tsx | Artwork and brief previews, coverage and production downloads           |
| styles/packmanage.css                  | Approved stylesheet and React integration styles                        |
| assets/README.md                       | Asset and font requirements                                             |
| reference/approved-index.html          | Approved original visual reference, excluded from production imports    |

## Dependencies

Use the repository lockfile. No dependency additions are required.
The inspected stack uses Next.js 16.4.6, React/React DOM 19.3.1 and TypeScript
7.0.2. The host retains pdfjs-dist, @google/genai, zod, jspdf and jspdf-autotable.
Inline icons require no icon package. No remote assets or font requests are added.
Typography matches the approved HTML's Inter/Geist/system-ui fallback stack.

## State ownership and navigation

Every business record is read directly from WorkspaceView. No canonical
artwork, analysis, revision, clarification, conflict, protection, summary or
finalization state is duplicated in the frontend. Local state contains only
landing/input visibility, filters, tabs, zoom, loading-image failures and
unsaved form values.

The controller screen values are create, review and package. Landing and a
temporary input-editing view are presentation navigation states. Start a revision
opens the input workspace. Analyze uses the canonical controller transition.
Returning to inputs preserves the workspace until an input change invalidates
analysis through existing actions. Reset requires confirmation and calls reset().
There is no production demo route or demo entry point.

## Component and interaction mapping

| UI interaction                       | Existing state or action                                        |
| ------------------------------------ | --------------------------------------------------------------- |
| Start a revision                     | Opens create presentation                                       |
| How it works                         | Scrolls and focuses #how-it-works                               |
| Upload, drop, replace artwork        | actions.uploadArtwork(file)                                     |
| Remove artwork                       | actions.reset(), then actions.setEmail(previousEmail)           |
| Load PDF page subset                 | actions.uploadArtwork(originalFile, selectedPages)              |
| Preview and file information         | view.artwork.pages, fileName, originalFile, totalPages          |
| Paste or edit email                  | actions.setEmail(value), view.email                             |
| Analyze                              | actions.analyze()                                               |
| Processing and errors                | isUploading, isAnalyzing, isExporting, error                    |
| Summary counts                       | view.summary                                                    |
| Annotation/card selection            | actions.selectRevision(id)                                      |
| Artwork page navigation              | actions.selectPage(pageNumber)                                  |
| Annotation visibility                | actions.toggleAnnotations()                                     |
| Zoom and fit                         | Local display state, 50–300% in 25% increments                  |
| Accept                               | actions.acceptRevision(id)                                      |
| Save draft or save and approve       | actions.saveRevision(id, RevisionEdit, approve)                 |
| Reject with reason                   | actions.rejectRevision(id, note)                                |
| Reopen                               | actions.reopenRevision(id)                                      |
| Verify box or textual location       | actions.verifyLocation(id, pageNumber, description?)            |
| Flag incorrect location              | actions.flagLocation(id)                                        |
| Record clarification                 | actions.answerQuestion(id, answer)                              |
| Apply recorded answer                | actions.applyAnswer(id)                                         |
| Resolve or defer question            | actions.resolveQuestion(id), deferQuestion(id)                  |
| Reanalyze with recorded answers      | actions.analyze(), after confirmation                           |
| Resolve conflict                     | actions.resolveConflict(id, note)                               |
| Confirm/exclude protection           | actions.reviewProtection(id, "confirmed" or "excluded")         |
| Blocker links                        | Select related revision or switch to the relevant inspector tab |
| Draft package                        | actions.openPackage()                                           |
| Finalize                             | actions.finalize()                                              |
| Package status and approved download | view.finalized and view.blockers                                |
| Return to review                     | actions.backToReview()                                          |
| PDF downloads                        | actions.exportPackage("draft" or "approved")                    |
| Original artwork download            | downloadOriginalArtwork(view.artwork)                           |
| Reset                                | actions.reset()                                                 |

## Artwork and annotations

prepareArtwork is the existing WorkspaceServices.processArtwork implementation.
The existing service supports PDF, PNG and JPEG, a 20 MiB input limit and one
to four selected original pages. Upload initially loads page 1. The page checkboxes collect an unsaved selection. Load selected pages explicitly
loads that subset through the same service.
pageCoverage reports included and excluded original page numbers.

ArtworkCanvas visually adapts the viewer shell and reuses the existing
components/artwork/AnnotationOverlay. Image and SVG share one exact aspect-ratio
container at every zoom level. The overlay keeps the existing pageAnnotations
and toRectangle geometry, keyboard controls and location states.

numberRevisions receives the full canonical revision array before filtering.
Package annotation selection uses packageRevisions while preserving that full
number map. Null boxes retain their list entry and textual location. Unavailable
pages display a location warning and are never silently loaded.

The existing LocationReview component supplies validated box confirmation and
page-specific textual verification, including flagging. Its surface is styled
to match the inspector. Textual verification clears the old box as the core
contract specifies.

## Analysis and review

PackManageApp wires analyze from lib/analysis-service.ts, which calls the existing
/api/analyze endpoint. Gemini credentials remain server-side. The frontend never
calls Gemini directly or manufactures successful results after errors.

RevisionCard reuses isApproved and revisionBlockers. The controller performs
the authoritative validation again. RevisionEdit fields are exactly newValue,
instruction, operation and reviewNote. Source quotations, original evidence,
location data and reasons remain canonical. Source links open the source panel
containing the reused EvidencePanel and its original email/answer anchors.

Questions require Record answer before Apply answer. Applying uses only declared
targets and reopens affected revisions. Resolve question calls the canonical
target checks. Review and approval follow the existing S5 sequence. Question
resolution is allowed before revision approval because blocking questions
themselves prevent approval. Conflict resolution reopens linked revisions.
Confirm/exclude protection calls the existing action and retains all decisions.

Finalization availability uses view.blockers. Finalize calls the existing action,
which checks again and moves to package on success. Every material change clears
finalization through the controller. Controls are disabled during upload, analysis
and export. The UI displays generic controller error text without clearing inputs.

## PDF package and original download

The handoff preview reuses revisionRows, packageRevisions and pageCoverage from
lib/export/package-data.ts. It therefore uses the same instruction rows as S6.
Confirmed protections, future dependencies, resolutions and outstanding items
are read directly from analysis. Rejected proposals stay outside actionable rows.

PDF buttons invoke actions.exportPackage(mode). PackManageApp supplies
exportDesignerPackage from lib/export-service.ts. Both controller and exporter
retain the existing validation. Approved download requires explicit finalization
and no blockers. Export failures remain in view.error for retry.

Original download calls the existing downloadOriginalArtwork function and preserves
the uploaded File bytes. The production frontend has no browser-print fallback.

## Remaining integration work

The included entry point already maps the typed visual layer to the real services.
The receiving project needs to copy the folder, activate the page export, update
page metadata, keep runtime assets and configure existing server credentials.
Then run real upload, Gemini, review and PDF acceptance tests with the challenge
artwork and email. No new backend implementation is required by this package.

## Validation and limits

See VALIDATION.md for recorded checks and visual comparison notes.

The standalone reference contains synthetic inputs for prior design validation.
It has no production imports and must remain a reference file. Production source
contains no synthetic analysis engine or fallback results.

The controller has no dedicated removeArtwork action. Remove composes reset()
and setEmail(previousEmail) to clear artwork and review while retaining the email.
Existing review removal requires confirmation. Reset workspace clears both inputs.

Runtime data and artwork proportions may change panel height and text wrapping.
Unknown product names and null values show explicit fallbacks. Long briefs scroll
inside the table preview. The approved responsive breakpoints remain in CSS.

State remains session-only as in the existing controller. Reloading clears it.
PDF font/script support and preview-resolution limits remain the S6 service limits.
No live Gemini request was performed during this export without server credentials.
