# PackManage

S1 feasibility prototype only. The final frontend and S2–S9 are not implemented.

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
```

The browser experiment uses an existing cached Chromium on this Mac. On another
machine, set `S1_CHROMIUM_PATH` to an installed Chromium executable. Optional
`S1_BASE_URL` overrides the local URL. The check writes synthetic input artwork,
a downloaded draft PDF, screenshots, and results under ignored `artifacts/s1/`.
It reports missing Gemini credentials as blocked, never as a successful AI test.

See [the S1 results](experiments/S1-results.md) for actual verification limits.
