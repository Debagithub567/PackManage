# S7 final integration verification

Verified locally on 2 December 2026 against the production Next.js server at
http://127.0.0.1:3000. S7 is ready for personal acceptance testing. No deployment.

## Integration and reused functionality

The approved `frontend/` package is now the primary interface through
`app/page.tsx`. All four screens use one existing `useWorkspace` controller:
landing → inputs → review → designer handoff. The real artwork service, PDF.js
worker, `/api/analyze`, Gemini service and configuration, canonical review rules,
annotation geometry, location verification, source panel, package formatters,
PDF generator and unchanged-original download service are reused. No backend,
contract, dependency, credential or model changes were needed.

Inspection found no TypeScript interface mismatches. Browser verification found
that populated React textareas needed explicit accessible names to keep their
labels stable after remounts. The integration also adds a return path from
unchanged inputs to existing review, and prevents analyzing an unapplied PDF page
selection. Stage browser scripts targeted the retired feasibility interface;
package commands now use the focused S7 smoke instead. Original stage scripts
remain historical records; their full earlier coverage was not repeated.

## Actual checks

- `npm run check`: passed.
- `npm run check:core`: passed unchanged S2 contracts and review rules, S3
  normalization, and S6 PDF engine checks.
- `npm run build`: passed, including Next.js production compilation, TypeScript,
  static page generation and the dynamic `/api/analyze` route.
- `npm run check:s7 -- --live`: passed the complete browser smoke on the final
  build. One real request returned 9 revisions, 4 clarification questions, 1
  protected element and no conflicts, using the existing `gemini-3.5-flash-lite`
  model in 10,043 ms. All actual revision titles appeared in the inspector.
- `node experiments/check-s7.mjs`: passed with the saved real S3 conflict response
  (3 revisions, 1 conflict, 2 protection decisions). This second flow replayed
  recorded provider data in Playwright only, with no Gemini call.
- Earlier in the same session, a live request returned 10 revisions and 5
  questions; its complete review/download flow also passed with that response
  replayed to avoid unnecessary provider calls while correcting test selectors.

Both completed flows verified:

- Landing, create, review and handoff rendering/navigation.
- Invalid PDF feedback and recovery; real two-page PDF processing and selected
  page loading; real PNG/JPEG processing after reset.
- Analysis loading, disabled controls and actual results; explicit error feedback
  for a test-intercepted unavailable provider, preserving existing review.
- Bidirectional annotation/card selection, cross-page selection, normalized box
  alignment, zoom/fit, location confirmation and incorrect-location flagging.
- Answer recording, application to explicit targets, deferral and resolution on
  the live response. Conflict explanation/resolution and confirm/exclude
  protection decisions on the recorded conflict response.
- Revision acceptance, editing with approval, rejection with explanation,
  reopening, summary updates and finalization blockers.
- Draft preparation while blocked, approved export disabled until explicit
  finalization, actual draft/approved PDF downloads independently parsed with
  PDF.js, and invalidation after a material review change.
- Original artwork download matches the uploaded PDF by SHA-256.
- Unchanged inputs can return to review without another AI request.
- A 390px-wide handoff fits the viewport. Desktop and mobile screenshots were
  visually inspected. No browser exceptions occurred.
- Exactly one successful analysis and one deliberately intercepted failure per
  smoke run; rendering, review and export triggered no implicit AI requests.

Raw responses, downloaded PDFs, screenshots and JSON results stay in ignored
`artifacts/s7/`. No credentials or local artifacts are tracked.

## Design and limits

The supplied stylesheet, typography stack, gradients, glossy buttons, spacing
and responsive breakpoints are unchanged. The only added visible control is
Return to review in the existing input footer, using the approved button style;
page-selection guidance is conditional. Existing package adaptations use real
uploaded artwork, canonical review/location controls and real PDF downloads.
The standalone HTML is an inert reference outside the application/public routes;
its synthetic logic is never imported into production.

No known integration blockers remain. This was a basic smoke test with synthetic
input artwork, not comprehensive acceptance testing across packaging designs,
all viewport sizes, browsers, arbitrary scripts or provider failure variants.
Existing limits remain: browser-session memory, up to four analyzed pages,
processed previews in exported PDFs, and PDF font glyph limitations. Original
file downloads preserve full fidelity. User acceptance testing is the next step.

## Run

Keep the existing `.env.local`. From the repository root:

```sh
npm run dev
```

URL: http://127.0.0.1:3000. The verified production build can instead be started
with `npm run start` after `npm run build`. A production server was left running
locally for immediate acceptance testing. Stop it before starting another server
on the same port. No Vercel deployment was performed.
