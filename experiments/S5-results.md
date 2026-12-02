# S5 — Human review, clarification, and finalization

## Scope and implementation

S2 already supplied domain decisions, question targeting, summaries, blockers and
controller actions; S4 supplied linked artwork selection and location review.
S5 wraps those in reusable revision review/editor, evidence, clarification,
conflict, protection, summary, and finalization components. The temporary page
now demonstrates the complete review lifecycle without final visual design.

Small domain corrections keep applying a question distinct from resolving it,
check targeted values before resolution, preserve human-edit notes, allow
explicitly documented actionable review operations without replacement text,
and reopen question resolution after successful reanalysis. Nonempty deferred
answers are included when reanalyzing. Changing an answer removes stale answer
sources until reapplied. No Gemini engine or artwork rendering rewrite.

## Actual checks

`npm run check:s5` uses the actual saved S3 complete and dynamic-conflict responses
through browser-only network interception, with the original synthetic PDF and
matching emails. Entered answers/resolution notes are explicit test inputs. No
new Gemini calls or production response fixtures were added.

Passed:

- Accept, edit/save pending, edit/approve, reject with reason and reopen; exact
  original sources preserved; human-edit note retained; S4 marker hide/restore
  and numbering synchronized. Missing replacement approval prevented.
- Record/defer/apply/explicitly resolve clarification; only declared targets
  change, exact answer sources retained, affected revisions remain pending.
  Resolution before application is prevented. Deferred blocking question shown.
- Reanalysis sends answers and preserves email/pages, resets decisions on success
  and preserves the complete existing analysis on a simulated service failure.
- Saved real conflict remains a blocker until a nonempty explanation; affected
  revisions reopen. Authorized future barcode supply stays a dependency.
- Protection confirmation/exclusion retain original data for S6.
- Pending decisions/conflict/protection blockers prevent finalization while draft
  preparation remains accessible. Three reviewed instructions (including removal
  without a replacement) explicitly finalize after blockers are resolved.
- Summary counts update; ordinary visibility changes retain finalization; saving
  a changed approved instruction clears it and returns that revision to pending.
- Existing S4 browser checks, S2 contract/review checks, TypeScript, production build.

Screenshot: ignored local `artifacts/s5/finalized-review.png`.
Browser results: ignored local `artifacts/s5/results.json`.
Run with a local server and the existing S3 artifacts; `S1_CHROMIUM_PATH` and
`S1_BASE_URL` override the browser/server defaults. Domain checks also verify a
documented actionable review operation requires no replacement value.

## Limits and next stage

No critical S5 blockers. Human instruction/description/resolution adequacy remains
a human decision; validation enforces the basic required fields and review rules.
Session state is memory-only. Production export and fresh live AI calls were not
tested in S5. The existing draft PDF remains the S1 adapter. S6 implements the
final multi-page annotated designer package using finalized analysis and shared
marker numbering. S7 design integration and deployment were not started.

Component interfaces, wiring, lifecycle and S6 consumption are documented in
`docs/frontend-integration.md`. No new API contracts or dependencies.
