# PackManage

S7 integrates the approved four-screen frontend with the existing S1–S6
workspace controller, artwork processing, Gemini analysis, annotations, human
review, finalization, and draft/approved designer PDFs. Ready for local acceptance
testing. No deployment has been performed.

## Run locally

Requires Node 22 or later. Keep the existing `.env.local` and Gemini model/key
configuration. For a fresh checkout only, copy `.env.example` to `.env.local` and
configure the server key. Never commit that file or use `NEXT_PUBLIC_` for secrets.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000. Start a revision, upload PDF/PNG/JPEG artwork, select
and load up to four original PDF pages, paste the change-request email, and
analyze. All AI proposals and locations require human review.

Download a draft at any point after analysis. Resolve blockers and explicitly
finalize to download an approved PDF. Download the unchanged original separately.
Workspace data lives in browser memory; reloading clears it. Submitted images
and email are processed by Google through the existing server API route.

To run the production build locally:

```sh
npm run build
npm run start
```

## Functional checks

With the local server running:

```sh
npm run check
npm run check:core
npm run build
# One real Gemini request, followed by browser review/download checks:
npm run check:s7 -- --live
# No AI calls: deterministic ordinary and edge-case journeys:
npm run check:s7
```

The current browser smoke test follows the single-issue workflow end to end,
including atomic approval, optional comments, deletion, advancement, inline missing
information, generation and all three PDF downloads. Default runs use explicit
edge-case fixtures; `--live` makes one real Gemini call using matching synthetic
packaging and email, then runs deterministic edge cases. Outputs remain in ignored
`artifacts/final-flow/`. Set `S1_CHROMIUM_PATH` for a Chromium executable on another
machine, and `S1_BASE_URL` to override the local server URL.

`check:s2` retains the existing pure contract/review checks. `check:core` also
runs the unchanged normalization and PDF engine checks. The S1/S3 browser commands
now run the S7 live smoke, and S4/S5/S6 browser commands run the S7 replay smoke
(S6 additionally runs its PDF engine check). Their original stage scripts remain
as historical test records for the retired feasibility interface.

See [S7 verification](experiments/S7-results.md) for actual results and limits.

## Integration

[frontend/integration/PackManageApp.tsx](frontend/integration/PackManageApp.tsx)
mounts one [useWorkspace](hooks/useWorkspace.ts) controller with the existing
artwork, analysis, and export services. [frontend/](frontend/README.md) supplies
the approved visual layer; [docs/frontend-integration.md](docs/frontend-integration.md)
and [shared types](lib/frontend.ts) describe the contract.

No new dependencies, paid services, backend, demo mode, persistence, or deployment
were added. PDFs use processed artwork previews; the separate original download
preserves the uploaded bytes. The existing Noto Sans PDF font supports common
Latin/Greek/Cyrillic text; unsupported glyphs produce an actionable export error.
Earlier engineering results remain in `experiments/S1-results.md` through
`experiments/S6-results.md` (S2 has pure automated checks).

## Final review and deliverables

The current review uses inline questions/conflicts, manager comments, Approve and
Remove, explicit protection confirmation, and Generate designer brief. Handoff
shows both synchronized outputs and offers complete-package, annotated-artwork,
and written-brief PDF downloads using S6. Saved manager comments have a dedicated
brief field. Run `npm run check:deliverables` for focused PDF verification.
See [final UX and deliverable results](experiments/final-ux-deliverables-results.md).

The final review shows exactly one issue, one comment/answer area, Approve/Delete,
and Previous/Next, with automatic advancement. Generation incorporates preservation
confirmation. See [final live acceptance results](experiments/final-completion-results.md).
