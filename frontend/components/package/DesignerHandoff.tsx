"use client";
import { preservationInstruction } from "../../../lib/workspace";
import type { FrontendProps } from "../../../lib/frontend";
import { packageDependencies, pageCoverage, revisionRows } from "../../../lib/export/package-data";
import { downloadOriginalArtwork } from "../../../lib/export-service";
import { ArtworkCanvas } from "../shared/ArtworkCanvas";
import { Badge, Spinner } from "../shared/UI";

export function DesignerHandoff({ view, actions }: FrontendProps) {
  const { analysis, artwork } = view;
  if (!analysis || !artwork) return null;
  const mode = view.finalized ? "approved" : "draft";
  const rows = revisionRows(analysis, mode);
  const dependencies = packageDependencies(analysis, mode);
  const coverage = pageCoverage(artwork);
  const busy = view.isUploading || view.isAnalyzing || view.isExporting;
  const pendingQuestions = analysis.clarifications.filter(
    (q) => q.resolution !== "resolved",
  );
  return (
    <div className="shell">
      <div className="heading row between">
        <div>
          <div className="eyebrow">Designer handoff</div>
          <h1>{analysis.productName || "Artwork revision"}</h1>
          <p>
            {view.summary?.approved ?? 0} approved revisions · Selected pages{" "}
            {coverage.selected.join(", ")} · Excluded pages{" "}
            {coverage.excluded.join(", ") || "None"}
          </p>
        </div>
        <Badge tone={view.finalized ? "good" : "warn"}>
          {view.finalized ? "Approved package" : "Draft package"}
        </Badge>
      </div>
      <div className="handoff-grid">
        <section className="panel pad stack">
          <h2>Annotated artwork — WHERE to change</h2>
          <ArtworkCanvas view={view} packageMode={mode} actions={actions} />
          <small>{artwork.fileName} · Original page numbers preserved. Issue numbers match the written brief. Textual-only locations have no invented marker.</small>
        </section>
        <section className="panel pad stack">
          <h2>Written designer brief — WHAT to change</h2>
          <div className="table-wrap">
            {rows.length ? (
              <table>
                <thead>
                  <tr>
                    {[
                      "Issue number",
                      "Element",
                      "Current",
                      "New",
                      "Location",
                      "Reason",
                      "Instruction / status",
                      "Source",
                      "Brand manager comments",
                    ].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row[0]}>
                      {row.map((cell, i) => (
                        <td key={i} style={{ whiteSpace: "pre-wrap" }}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p>No actionable revisions.</p>
            )}
          </div>
          <h3>DO NOT CHANGE</h3><p className="small">{preservationInstruction}</p>
          {analysis.protectedElements
            .filter((p) => p.status === "confirmed")
            .map((p) => (
              <p className="small" key={p.id}>
                {p.element} · Page {p.location.pageNumber ?? "unknown"} ·{" "}
                {p.location.description}
                <br />
                {p.reason}
              </p>
            ))}
          {!analysis.protectedElements.some(
            (p) => p.status === "confirmed",
          ) && <p className="small">No confirmed protections.</p>}
          <h3>Future dependencies</h3>
          {dependencies.map((d) => (
            <p className="small" key={d.id}>
              {d.description}
              <br />
              {d.nextAction}
            </p>
          ))}
          {!dependencies.length && (
            <p className="small">None recorded.</p>
          )}
          {(view.blockers.length > 0 || pendingQuestions.length > 0) && (
            <>
              <h3>Outstanding issues</h3>
              <ul className="blockers">
                {view.blockers.map((b, i) => (
                  <li key={i}>
                    {b.entityId} · {b.message}
                  </li>
                ))}
                {pendingQuestions.map((q) => (
                  <li key={q.id}>
                    {q.question} · {q.blocking ? "Blocking" : "Nonblocking"}
                  </li>
                ))}
              </ul>
            </>
          )}
          {analysis.conflicts
            .filter((c) => c.resolutionNote)
            .map((c) => (
              <div key={c.id}>
                <h3>Conflict resolution</h3>
                <p className="small">
                  {c.description}
                  <br />
                  {c.resolutionNote}
                </p>
              </div>
            ))}
        </section>
      </div>
      <div className="panel review-footer row between">
        <button disabled={busy} onClick={actions.backToReview}>
          Return to review
        </button>
        <div className="row">
          <button className="primary" disabled={busy || !view.finalized || view.blockers.length > 0} onClick={() => void actions.exportPackage("approved")}>
            Download complete revision package PDF
          </button>
          <button disabled={busy || !view.finalized || view.blockers.length > 0} onClick={() => void actions.exportPackage("approved", "artwork")}>
            Download annotated artwork PDF
          </button>
          <button disabled={busy || !view.finalized || view.blockers.length > 0} onClick={() => void actions.exportPackage("approved", "brief")}>
            Download written designer brief PDF
          </button>
          <button className="quiet" disabled={busy} onClick={() => downloadOriginalArtwork(artwork)}>Download original artwork</button>
          <button className="quiet" disabled={busy} onClick={() => void actions.exportPackage("draft")}>Download draft PDF</button>
        </div>
      </div>
      {view.isExporting && (
        <p className="notice">
          <Spinner>Generating designer package PDF…</Spinner>
        </p>
      )}
    </div>
  );
}
