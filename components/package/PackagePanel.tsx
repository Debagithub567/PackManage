"use client";

import type { FrontendProps, WorkspaceActions } from "../../lib/frontend";
import type { Analysis, ArtworkDocument } from "../../lib/contracts";
import { pageCoverage, revisionRows } from "../../lib/export/package-data";
import { downloadOriginalArtwork } from "../../lib/export-service";

export interface PackageSummaryProps { artwork: ArtworkDocument; analysis: Analysis; finalized: boolean }
export function PackageSummary({ artwork, analysis, finalized }: PackageSummaryProps) {
  const coverage = pageCoverage(artwork);
  return <section aria-label="Package summary"><h2>Designer package</h2>
    <p>{analysis.productName || "Product name not supplied"} — <strong>{finalized ? "Approved and finalized" : "Draft; not finalized"}</strong></p>
    <p>Original file: {artwork.fileName}; {artwork.totalPages} original pages.</p>
    <p>Selected and analyzed pages: {coverage.selected.join(", ")}. Excluded pages (not analyzed): {coverage.excluded.join(", ") || "None"}.</p>
    <p>PDF includes selected annotated artwork, revision brief, confirmed preservation instructions, dependencies and relevant review information.</p>
  </section>;
}
export interface RevisionBriefPreviewProps { analysis: Analysis; mode: "draft" | "approved" }
export function RevisionBriefPreview({ analysis, mode }: RevisionBriefPreviewProps) {
  const head = ["Revision ID", "Element", "Current value", "New value", "Location", "Reason", "Operation / instruction / status", "Source", "Brand manager comments"];
  return <details><summary>Revision brief preview ({mode})</summary><div style={{ overflowX: "auto" }}>
    <table style={{ borderCollapse: "collapse", width: "100%" }}><thead><tr>{head.map(label => <th key={label} style={{ textAlign: "left", padding: 8 }}>{label}</th>)}</tr></thead>
      <tbody>{revisionRows(analysis, mode).map(row => <tr key={row[0]}>{row.map((cell, i) => <td key={i} style={{ verticalAlign: "top", whiteSpace: "pre-wrap", padding: 8, border: "1px solid #9ca3af", minWidth: 110 }}>{cell}</td>)}</tr>)}</tbody>
    </table>
  </div></details>;
}
export interface ExportControlsProps {
  artwork: ArtworkDocument; finalized: boolean; hasBlockers: boolean; isExporting: boolean;
  onExport: WorkspaceActions["exportPackage"]; disabled?: boolean;
}
export function ExportControls({ artwork, finalized, hasBlockers, isExporting, onExport, disabled }: ExportControlsProps) {
  return <section aria-label="Package downloads">
    <button disabled={disabled || isExporting} onClick={() => void onExport("draft")}>Download draft PDF</button>{" "}
    <button disabled={disabled || isExporting || !finalized || hasBlockers} onClick={() => void onExport("approved")}>Download approved PDF</button>{" "}
    <button disabled={disabled || isExporting} onClick={() => downloadOriginalArtwork(artwork)}>Download original artwork</button>
    {isExporting && <p role="status">Generating designer package PDF…</p>}
    {!finalized && <p>Approved download requires explicit finalization with no blockers.</p>}
  </section>;
}
// Reuse the existing controlled S4 ArtworkViewer alongside this panel for preview.
export function PackagePanel({ view, actions }: FrontendProps) {
  if (!view.artwork || !view.analysis) return null;
  const disabled = view.isUploading || view.isAnalyzing;
  return <section aria-label="Designer handoff package">
    <PackageSummary artwork={view.artwork} analysis={view.analysis} finalized={view.finalized} />
    <ExportControls artwork={view.artwork} finalized={view.finalized} hasBlockers={!!view.blockers.length}
      isExporting={view.isExporting} onExport={actions.exportPackage} disabled={disabled} />
    <RevisionBriefPreview analysis={view.analysis} mode={view.finalized ? "approved" : "draft"} />
    <details><summary>Confirmed DO NOT CHANGE instructions</summary>
      <ul>{view.analysis.protectedElements.filter(p => p.status === "confirmed").map(p => <li key={p.id}>{p.element}: {p.reason} — Page {p.location.pageNumber ?? "unknown"}: {p.location.description}</li>)}</ul>
      {!view.analysis.protectedElements.some(p => p.status === "confirmed") && <p>None confirmed.</p>}
    </details>
  </section>;
}
