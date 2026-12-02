# S1 feasibility results — 2 December 2026

Status: PDF/browser feasibility verified; live AI gates blocked by missing credentials.

## Implemented

- Minimal Next.js test page, one selected artwork page per analysis.
- Browser PDF.js rendering, selectable-text extraction, PDF page selection,
  PNG/JPEG decoding, and bounded analysis-image generation.
- Server-only Gemini route with a small structured proposal schema, source-quote
  checks, bounding-box validation, timeout, and safe failure messages.
- Proposal overlays and draft PDF image/vector-annotation export code.
- Synthetic artwork and a repeatable browser experiment. No canned AI results.

The modules are deliberately small experiments to reuse in later stages;
application-wide contracts and review workflow remain S2/S5 work.

## Actual functional results

- `npm run check`: passed.
- `npm run build`: passed; static test page and dynamic analysis route compiled.
- Chromium browser: PDF rendered; text included the real fixture's `480 g`.
- Selecting page 2 and returning to page 1: passed.
- Browser draft PDF download, PDF signature, reopening, draft label, and second
  brief page rendering: passed. The brief table had no AI rows because AI is blocked.
- JPEG and PNG upload: passed.
- Input PDF checksum remained unchanged: passed.
- Browser page errors: none in the successful run.
- Missing-key request: HTTP 503 with an actionable configuration message.

One installed-library mismatch was found and fixed: PDF.js cleanup uses the
loading task's `destroy()` method. The worker is copied from the exact installed
package by `postinstall`, avoiding CDN/version mismatches.

## Unverified gates

No `GEMINI_API_KEY` was present in the environment or `.env.local` during the run.
Therefore model access/free quota, real multimodal structured analysis, direct and
indirect semantic correctness, text/graphic bounding-box usability, and AI-backed
annotated export remain unverified. The model is a documentation-backed candidate,
not an experimentally confirmed selection.

After configuring `.env.local`, rerun the experiment and inspect the generated
`live-analysis.json` and `live-annotations.png`. Confirm the weight update, peach
graphic impact, missing nutrition clarification, and brand protection. A non-null
box alone does not prove useful localization.

No production deployment, paid service, final visual frontend, approval workflow,
or S2 implementation was performed. Original engineering documents are unchanged.
