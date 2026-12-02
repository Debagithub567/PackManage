"use client";

import { useWorkspace } from "../hooks/useWorkspace";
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
  return <main style={{ fontFamily: "sans-serif", maxWidth: 1100, margin: "2rem auto", padding: "1rem" }}>
    <h1>PackManage — AI engine test</h1>
    <p>Temporary interface. All proposals and locations require human review.</p>
    <p>Artwork and email are sent to Google. Use public or synthetic inputs.</p>
    <label>Artwork <input aria-label="Artwork" type="file" accept="application/pdf,image/png,image/jpeg" disabled={busy}
      onChange={e => { const file = e.target.files?.[0]; if (file) void actions.uploadArtwork(file); }} /></label>
    {artwork && page && <>
      <p data-testid="artwork-info">Page {page.pageNumber} of {artwork.totalPages}; {page.width} × {page.height}; extracted text: {page.extractedText || "No text layer"}</p>
      <p>Analysis covers selected pages: {artwork.pages.map(p => p.pageNumber).join(", ")} of {artwork.totalPages}.</p>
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
    <p><label>Change request<br /><textarea aria-label="Change request" rows={5} cols={90} value={view.email} disabled={busy} onChange={e => actions.setEmail(e.target.value)} /></label></p>
    <button disabled={busy || !artwork || !view.email.trim()} onClick={() => void actions.analyze()}>Analyze with Gemini</button>{" "}
    <button disabled={busy || !view.analysis} onClick={() => void actions.exportPackage("draft")}>Export test draft PDF</button>
    {busy && <p role="status">Processing…</p>}
    {view.error && <p role="alert">{view.error}</p>}
    <p data-testid="workspace-state">Workspace: {view.screen}; proposals: {view.analysis?.revisions.length ?? 0}; approved: {view.summary?.approved ?? 0}</p>
    {page && <div style={{ position: "relative", width: "100%" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="Original selected artwork page" src={page.previewUrl} style={{ width: "100%", display: "block" }} />
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
        {view.analysis?.revisions.filter(r => r.location.pageNumber === page.pageNumber).map(r => {
          const box = r.location.boundingBox;
          return box && <g key={r.id}>
            <rect x={box[1]} y={box[0]} width={box[3] - box[1]} height={box[2] - box[0]} fill="none" stroke="red" strokeWidth={2} />
            <text x={box[1]} y={Math.max(14, box[0] - 3)} fill="red" fontSize={14}>{r.id}</text>
          </g>;
        })}
      </svg>
    </div>}
    {view.analysis && <pre data-testid="proposal" style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(view.analysis, null, 2)}</pre>}
  </main>;
}
