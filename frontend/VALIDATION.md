# Frontend validation

Validated on 2 December 2026 against PackManage main
d2948a871716d4615d717ca99dbf0299a289b5e2.

## Build and interface checks

- Mounted integration/PackManageApp.tsx through app/page.tsx in a disposable
  checkout of the existing repository.
- npm ci completed with the repository lockfile and generated the existing
  pdf.worker.min.mjs asset.
- npm run check passed against the existing shared contracts.
- npm run build passed with the production entry point and /api/analyze route.
- All relative source imports resolve inside frontend/ or the inspected host
  repository. No dependency additions are required.
- The package includes all frontend source, CSS and the approved HTML reference.
- Production imports do not load the reference HTML or a synthetic analysis result.

## Browser checks

The environment preview launcher injects flags unsupported by Next.js.
Browser checks therefore served the generated build's HTML, JavaScript and assets
through the static preview service. No production server behavior was inferred
from static hosting.

A temporary, separate validation harness supplied a synthetic analysis response
to the existing useWorkspace controller. It reused real prepareArtwork and
exportDesignerPackage. The harness is excluded from the ZIP and removed from the
validation checkout before the final production build.

Observed in Chrome:

- Approved landing hero and input workspace rendered with matching typography,
  surfaces, colors and overall layout.
- Start a revision opened the artwork/email workspace directly.
- Uploaded and processed a two-page synthetic PDF using the existing PDF worker.
- Entered the email and opened the review screen.
- Selected a revision, confirmed its box and approved it.
- Confirmed a protected element and observed finalization become available.
- Opened the edit dialog, changed the proposed value and saved with approval.
- Finalized the package, rendered designer handoff and initiated an approved PDF
  download through the existing S6 exporter.
- Returned to review and reopened a revision. The package became draft and the
  approved PDF button became disabled.

The final source also includes question, conflict, rejection, textual-location,
filtering, source navigation and reset controls using inspected typed callbacks.
These paths were checked at build/type level. Their complete real-data browser
acceptance remains part of receiving-project integration testing.

## Visual comparison and supported differences

The approved HTML is preserved byte-for-byte in reference/approved-index.html.
The landing hero markup and CSS were ported from that file. Other screens use
the same classes, palette, spacing rules, buttons, panels and breakpoints.

Business behavior follows the existing contract. The production clarification
form has a Record answer step before Apply answer. Uploaded artwork replaces
the illustrative sample pack. Null data and long real content use explicit
fallbacks and scrollable containers. Location verification expands the existing
S4 control inside the inspector. PDF download uses S6 instead of browser printing.

The real upload limit displayed is 20 MiB, matching processArtwork. PDF page
checkboxes collect an unsaved selection, with Load selected pages applying it
through the existing processor. Remove artwork composes reset and setEmail to
preserve the current email. These are documented integration adaptations.

Responsive CSS retains the approved desktop and mobile breakpoints. The desktop
screens were visually inspected in the browser. A device-by-device mobile
screenshot comparison and pixel-difference comparison were not performed.

## Receiving-project verification

Use real challenge artwork and email after configuring the existing Gemini
server credentials. Verify provider errors, multipage selection, questions,
conflicts, protected elements, sources, finalization, original-file fidelity and
both generated PDF modes. No live Gemini request was made for this export.
The PDF download was observed, but the resulting PDF was not independently
rendered and inspected during this frontend export.
