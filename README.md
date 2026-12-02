# PackManage

S1 feasibility is verified on synthetic artwork. S2 provides shared contracts,
headless workspace state, and basic review rules. S3–S9 and the final frontend
are not implemented; the running page remains the S1 experiment.

## Run locally

Requires Node 22 or later.

```sh
npm ci
cp .env.example .env.local
# Set GEMINI_API_KEY in .env.local, then:
npm run dev
```

Open http://127.0.0.1:3000. Upload a PDF/PNG/JPEG, select one page,
paste a change request, and analyze. All AI results are unapproved proposals.
The export button generates a feasibility draft, not a finalized designer brief.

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

## S1 checks

```sh
npm run check
npm run build
# With the local server running:
npm run check:s1
# Pure S2 contract and review checks (no API key or network needed):
npm run check:s2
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

S2 checks exercise approval blockers, explicit human decisions, targeted answers,
location verification, rejected-instruction notes, authorized removals, and fresh
analysis reset. The finalized API contract is defined, but its Gemini adapter is
S3 work; the current `/api/analyze` still uses the S1 `email + image` request.
No full review UI or finalized export package is claimed yet.
