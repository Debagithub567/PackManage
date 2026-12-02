# PackManage

S1–S6 provide verified Gemini analysis, shared contracts, browser artwork
processing, workspace state, and an interactive SVG annotation viewer with location
verification, clarification, human review, and explicit finalization. The running
page is a temporary test interface. S7–S9 and the final
visual frontend remain.

## Run locally

Requires Node 22 or later.

```sh
npm ci
cp .env.example .env.local
# Set GEMINI_API_KEY in .env.local, then:
npm run dev
```

Open http://127.0.0.1:3000. Upload a PDF/PNG/JPEG, select a page (or load all pages
when there are at most four), paste a change request, and analyze. All AI results
are unapproved proposals with unverified locations.
Download a complete draft designer PDF at any time after analysis. Review and
explicitly finalize to enable approved PDF download. Download the unchanged original
artwork separately.

Get a free Gemini Developer API key from https://aistudio.google.com/api-keys.
Select a project using the free tier; do not enable Cloud Billing or upgrade the
project. Put the key only in `.env.local` as `GEMINI_API_KEY=...`. The optional
`GEMINI_MODEL` chooses the model; the initial documentation-backed candidate is
`gemini-3.5-flash-lite`, verified by the S1 live request. Quota and availability
can still change.
Never paste the key into chat, commit it, or prefix it with `NEXT_PUBLIC_`.

Use public or synthetic artwork and requests: the submitted page and email are
processed by Google. The original upload remains in browser memory. No database,
paid fallback, authentication, persistence, or deployment is included.

## Functional checks

```sh
npm run check
npm run build
# With the local server running:
npm run check:s1
# Pure S2 contract and review checks (no API key or network needed):
npm run check:s2
# S3 normalization checks and three real AI browser requests:
npm run check:s3
# S4 browser checks replay a saved real S3 response (no AI requests):
npm run check:s4
# S5 review browser checks with saved S3 responses (no AI requests):
npm run check:s5
# S6 browser downloads and offline PDF extraction (no AI requests):
npm run check:s6
```

The browser experiment uses an existing cached Chromium on this Mac. On another
machine, set `S1_CHROMIUM_PATH` to an installed Chromium executable. Optional
`S1_BASE_URL` overrides the local URL. The check writes synthetic input artwork,
a downloaded draft PDF, screenshots, and results under ignored `artifacts/s1/`.
It reports missing Gemini credentials as blocked, never as a successful AI test.

See [the S1 results](experiments/S1-results.md) for actual verification limits.

## Frontend handoff

Give ChatGPT Work [docs/frontend-integration.md](docs/frontend-integration.md),
[lib/contracts.ts](lib/contracts.ts), and [lib/frontend.ts](lib/frontend.ts).
The headless [useWorkspace](hooks/useWorkspace.ts) controller owns input state,
linked selection, review actions, finalization, and recovery. It receives processing,
analysis, and export services so the visual components stay independent.

S2 checks exercise approval blockers and review rules. S3 implements the finalized
request/response contract, validates sources and links, handles unknown replacements,
and retains supplied answer evidence. `lib/analysis-service.ts` is the real browser
analysis service for `useWorkspace`; `lib/artwork-service.ts` adapts S1 preprocessing.
Review controls and complete draft/approved package exports are available. See
[S3 results](experiments/S3-results.md) for measured results and limits.

S4 adds reusable viewer, overlay, revision list, and location review components.
See [S4 results](experiments/S4-results.md) and the component interfaces/example in
[the frontend contract](docs/frontend-integration.md#s4-reusable-annotation-components).

S5 adds revision editing, evidence, clarification, conflict, protection, summary,
and finalization components using the same controller. See
[S5 results](experiments/S5-results.md) and the S5 section of the frontend contract.
Successful reanalysis resets decisions; failure retains the current review.

S6 provides multi-page annotated designer PDFs, stable numbered revision briefs,
confirmed preservation instructions, dependencies, and separate original downloads.
See [S6 results](experiments/S6-results.md) and the production export section in
[the frontend contract](docs/frontend-integration.md#s6-production-designer-package-export).
The bundled font supports common Latin/Greek/Cyrillic text; unsupported glyphs
produce an export error instead of missing text. Existing processed artwork
previews are used in the handoff PDF; original-file downloads preserve source quality.
