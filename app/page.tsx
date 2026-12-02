"use client";

import { useWorkspace } from "../hooks/useWorkspace";
import { useState } from "react";
import { ArtworkViewer } from "../components/artwork/ArtworkViewer";
import { RevisionList } from "../components/artwork/RevisionList";
import { ProtectedElementsPanel } from "../components/review/ProtectedElementsPanel";
import { ReviewSummary } from "../components/review/ReviewSummary";
import { FinalizationPanel } from "../components/review/FinalizationPanel";
import { ClarificationPanel } from "../components/review/ClarificationPanel";
import { ConflictPanel } from "../components/review/ConflictPanel";
import { RevisionReview } from "../components/review/RevisionReview";
import { EvidencePanel } from "../components/review/EvidencePanel";
import { LocationReview } from "../components/artwork/LocationReview";
import { numberRevisions } from "../lib/artwork/annotations";
import { analyze } from "../lib/analysis-service";
import { prepareArtwork } from "../lib/artwork-service";
import { createDraftPdf } from "../lib/feasibility/export";
import type { WorkspaceServices } from "../lib/frontend";

// Temporary adapter to preserve the S1 single-page draft experiment. The full
// multi-page approved designer package remains S6 work.
const services: WorkspaceServices = {
  processArtwork: prepareArtwork,
  analyze,
  async exportPackage({ artwork, analysis, mode }) {
    if (mode !== "draft") throw new Error("The final package exporter will be integrated in S6.");
    const page = artwork.pages[0];
    const proposal = {
      revisions: analysis.revisions.filter(r => r.location.pageNumber === page.pageNumber).map(r => ({
        ...r, sourceQuote: r.sources.map(s => s.quote).join("; "), boundingBox: r.location.boundingBox,
      })),
      questions: analysis.clarifications.map(q => q.question), conflicts: analysis.conflicts.map(c => c.description),
      protectedElements: analysis.protectedElements.map(p => p.element), warnings: analysis.warnings,
    };
    const blob = createDraftPdf({ ...page, mimeType: "image/jpeg", pageCount: artwork.totalPages }, proposal);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = "PackManage_S1_Draft.pdf"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
};

export default function FeasibilityPage() {
  const { view, actions } = useWorkspace(services);
  const artwork = view.artwork;
  const page = artwork?.pages.find(p => p.pageNumber === view.selectedPageNumber);
  const busy = view.isUploading || view.isAnalyzing || view.isExporting;
  const [filter, setFilter] = useState("all");
  const [pageSelection, setPageSelection] = useState("1");
  const revisions = view.analysis?.revisions ?? [];
  const markerNumbers = numberRevisions(revisions);
  const visibleRevisions = revisions.filter(r => filter === "all" || r.kind === filter);
  const selectedRevision = revisions.find(r => r.id === view.selectedRevisionId) ?? null;
  return <main style={{ fontFamily: "sans-serif", maxWidth: 1100, margin: "2rem auto", padding: "1rem" }}>
    <h1>PackManage — AI engine test</h1>
    <p>Temporary interface. All proposals and locations require human review.</p>
    <p>Artwork and email are sent to Google. Use public or synthetic inputs.</p>
    <label>Artwork <input aria-label="Artwork" type="file" accept="application/pdf,image/png,image/jpeg" disabled={busy}
      onChange={e => { const file = e.target.files?.[0]; if (file) void actions.uploadArtwork(file); }} /></label>
    {artwork && page && <>
      <p data-testid="artwork-info">Page {page.pageNumber} of {artwork.totalPages}; {page.width} × {page.height}; extracted text: {page.extractedText || "No text layer"}</p>
      <p>Analysis covers selected pages: {artwork.pages.map(p => p.pageNumber).join(", ")} of {artwork.totalPages}.</p>
      <label>Pages to analyze <input aria-label="Pages to analyze" value={pageSelection} disabled={busy} onChange={e => setPageSelection(e.target.value)} placeholder="1,3" /></label>{" "}
      <button disabled={busy} onClick={() => void actions.uploadArtwork(artwork.originalFile, pageSelection.split(",").map(value => Number(value.trim())))}>Load selected pages</button>
      {artwork.totalPages > 1 && <>
        <label>Selected page <select aria-label="Selected page" disabled={busy} value={page.pageNumber} onChange={e => {
          const number = Number(e.target.value);
          if (artwork.pages.some(p => p.pageNumber === number)) actions.selectPage(number);
          else void actions.uploadArtwork(artwork.originalFile, [number]);
        }}>
          {Array.from({ length: artwork.totalPages }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
        </select></label>{" "}
        {artwork.totalPages <= 4 && <button disabled={busy} onClick={() => void actions.uploadArtwork(artwork.originalFile, Array.from({ length: artwork.totalPages }, (_, i) => i + 1))}>Load all pages for analysis</button>}
      </>}
    </>}
    <p><label>Change request<br /><textarea aria-label="Change request" rows={5} cols={90} style={{ maxWidth: "100%", boxSizing: "border-box" }} value={view.email} disabled={busy} onChange={e => actions.setEmail(e.target.value)} /></label></p>
    <button disabled={busy || !artwork || !view.email.trim()} onClick={() => void actions.analyze()}>Analyze with Gemini</button>{" "}
    <button disabled={busy || !view.analysis} onClick={() => void actions.exportPackage("draft")}>Export test draft PDF</button>
    {view.analysis && <p>Analyzing again replaces proposals and resets review decisions on success. Failed analysis preserves your review.</p>}
    {busy && <p role="status">Processing…</p>}
    {view.error && <p role="alert">{view.error}</p>}
    <p data-testid="workspace-state">Workspace: {view.screen}; proposals: {view.analysis?.revisions.length ?? 0}; approved: {view.summary?.approved ?? 0}</p>
    <ReviewSummary summary={view.summary} />
    {artwork && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: 16 }}>
      <ArtworkViewer artwork={artwork} revisions={visibleRevisions} markerNumbers={markerNumbers}
        selectedPageNumber={view.selectedPageNumber} selectedRevisionId={view.selectedRevisionId}
        showAnnotations={view.showAnnotations} onSelectRevision={actions.selectRevision}
        onSelectPage={actions.selectPage} onToggleAnnotations={actions.toggleAnnotations} disabled={busy} />
      <div>
        <label>Revision filter <select aria-label="Revision filter" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">All</option><option value="direct">Direct</option><option value="indirect">Indirect</option>
        </select></label>
        <RevisionList revisions={visibleRevisions} markerNumbers={markerNumbers} selectedRevisionId={view.selectedRevisionId}
          onSelectRevision={actions.selectRevision} disabled={busy} />
        <LocationReview revision={selectedRevision} pages={artwork.pages} onVerify={actions.verifyLocation} onFlag={actions.flagLocation} disabled={busy} />
        {view.analysis && <>
          <RevisionReview key={selectedRevision?.id ?? "none"} revision={selectedRevision} number={selectedRevision ? markerNumbers[selectedRevision.id] : undefined}
            analysis={view.analysis} actions={actions} disabled={busy} />
          <EvidencePanel email={view.email} revision={selectedRevision} clarifications={view.analysis.clarifications} />
        </>}
      </div>
    </div>}
    {view.analysis && <>
      <ClarificationPanel clarifications={view.analysis.clarifications} actions={actions} disabled={busy} />
      <ConflictPanel conflicts={view.analysis.conflicts} onResolve={actions.resolveConflict} onSelectRevision={actions.selectRevision} disabled={busy} />
      <ProtectedElementsPanel elements={view.analysis.protectedElements} onReview={actions.reviewProtection} disabled={busy} />
      {!!view.analysis.dependencies.length && <section aria-label="Future dependencies"><h2>Authorized future dependencies</h2><ul>
        {view.analysis.dependencies.map(d => <li key={d.id}>{d.id}: {d.description} Next action: {d.nextAction} ({d.revisionIds.join(", ")})</li>)}
      </ul></section>}
      {!!view.analysis.warnings.length && <section aria-label="Analysis warnings"><h2>Analysis warnings</h2><ul>{view.analysis.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul></section>}
      <FinalizationPanel view={view} actions={actions} disabled={busy} />
    </>}
    {view.analysis && <pre data-testid="proposal" style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(view.analysis, null, 2)}</pre>}
  </main>;
}
