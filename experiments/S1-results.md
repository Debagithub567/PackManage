# S1 feasibility results — 2 December 2026

Status: essential S1 gates passed on a synthetic packaging fixture; production and real commercial artwork remain untested.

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
  brief page rendering: passed, including rows from real Gemini analysis.
- JPEG and PNG upload: passed.
- Input PDF checksum remained unchanged: passed.
- Browser page errors: none in the successful run.
- Missing-key request: HTTP 503 with an actionable configuration message.

One installed-library mismatch was found and fixed: PDF.js cleanup uses the
loading task's `destroy()` method. The worker is copied from the exact installed
package by `postinstall`, avoiding CDN/version mismatches.

## Live AI results

- `gemini-3.5-flash-lite`: successful multimodal structured response in 2,806 ms.
- Six proposals: weight, flavour text, fruit graphic, marketing claim, ingredient
  list, and nutrition verification. Five text boxes and one graphic box.
- Visual inspection confirmed boxes identify the intended text and peach graphic.
- Ingredient and nutrition replacements remained null; targeted questions asked
  for authorized values instead of inventing nutritional numbers.
- ORCHARD brand protection was returned.
- The exported draft containing AI rows reopened successfully in the browser.
- Live evidence is local in ignored `artifacts/s1/live-analysis.json`,
  `live-annotations.png`, `results.json`, and `PackManage_S1_Draft.pdf`.

The original `gemini-3.8-flash` returned provider 503 overload. An older
`gemini-2.5-flash` attempt returned 404 for new users. Google recommended
Flash-Lite; its Standard free tier is listed at
https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite.
The local model setting and example were changed to the successful model.
No billing configuration or paid fallback was enabled. The API key does not
independently disclose the project's billing tier; account billing was not audited.

The constrained-decoding schema initially exceeded the provider state budget.
Removing array cardinality constraints from the provider schema fixed this;
local Zod validation still enforces response sizes and four-coordinate boxes.

## Practical limits

This was a real API call on synthetic uploaded artwork, not validation on a
supplied commercial packaging file. One successful fixture does not establish
accuracy for dense or scanned artwork. The model still inferred marketing copy
and occasionally labeled downstream changes as direct. All results remain
unapproved proposals requiring human review; prompt instructions alone do not
guarantee factual correctness. A second distinct email/dynamic-output test is
still part of later end-to-end verification, not a claimed S1 result.

No production deployment, paid service, final visual frontend, or full review
workflow was performed. Original engineering documents are unchanged.
