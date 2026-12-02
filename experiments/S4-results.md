# S4 — Interactive artwork annotation results

S4 implements the visual localization layer between S3 analysis and S5 human
review. The temporary page demonstrates reusable components; final frontend
integration, full review UI, and export remain later stages.

## Verified functionality

- Actual saved S3 Gemini response (`artifacts/s3/complete.json`) rendered text and
  graphic boxes on the same original two-page PDF used for that analysis.
- Marker clicks selected cards; card selection highlighted markers and switched
  original pages. Selection remained controlled by `useWorkspace`.
- Normalized rectangle centerlines aligned with the image within 1 CSS pixel at
  75%, 100%, and 125% zoom at 720px and 1200px browser widths. Checks account for
  SVG non-scaling stroke extents.
- Page switching, filtering, visibility, confirm/flag, accept/reject/reopen kept
  canonical marker numbers. Rejected boxes hid; cards remained accessible.
- Null-box revisions retained textual locations. Explicit page-specific textual
  verification created no invented box. Confirm required a usable loaded box.
- A failed preview displayed an error and recovered on retry without losing data.
- Original selected pages 1 and 3 retained their numbers; only current-page boxes
  appeared. An unavailable page location retained the current preview and warning.
- Landscape PDF, JPEG, and PNG previews preserved aspect ratio and zoom geometry.
- `npm run check:s2`, `npm run check`, and `npm run build` passed.

## Method and limits

Run a local server, then `npm run check:s4`. The browser test intercepts only its
own API requests to replay a saved successful real S3 response: no new Gemini
calls, production fixtures, or rendering AI calls were added. It requires that
ignored S3 response artifact and an installed cached Chromium (or
`S1_CHROMIUM_PATH`). `S1_BASE_URL` may override the local server.

The actual response has usable boxes throughout. Null/invalid-box and unavailable
page cases therefore use explicit test copies, not claimed new AI results. A
third landscape PDF page and JPEG/PNG uploads likewise reuse test-remapped boxes
for geometry checks only; fresh AI localization on those inputs was not tested.

Screenshot: `artifacts/s4/real-ai-viewer.png` (actual S3 artwork and response).
Generated inputs and screenshots remain ignored local artifacts.

No critical S4 blockers. Manual box editing, overlap avoidance, final styling,
full S5 review/clarification workflow, S6 final PDF, and deployment are not included.
The component interfaces and wiring are in `docs/frontend-integration.md`.
