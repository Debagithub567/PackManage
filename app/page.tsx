"use client";

import { useState } from "react";
import { processArtwork, type ProcessedArtwork } from "../lib/feasibility/artwork";
import { createDraftPdf } from "../lib/feasibility/export";
import { validBox, type Proposal } from "../lib/feasibility/schema";

export default function FeasibilityPage() {
  const [file, setFile] = useState<File | null>(null);
  const [artwork, setArtwork] = useState<ProcessedArtwork | null>(null);
  const [email, setEmail] = useState("");
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState("");

  async function load(nextFile: File, page = 1) {
    setBusy(true); setError(""); setProposal(null); setResult(""); setArtwork(null);
    try { setArtwork(await processArtwork(nextFile, page)); setFile(nextFile); }
    catch (e) { setError(e instanceof Error ? e.message : "Artwork processing failed"); }
    finally { setBusy(false); }
  }
  async function analyze() {
    if (!artwork || !email.trim()) return;
    setBusy(true); setError(""); setProposal(null); setResult("");
    try {
      const body = JSON.stringify({ email, image: { mimeType: artwork.mimeType, base64: artwork.base64, extractedText: artwork.extractedText } });
      if (new TextEncoder().encode(body).length > 4_000_000) throw new Error("Request exceeds 4 MB.");
      const response = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis failed");
      setProposal(data.proposal); setResult(`${data.model}: ${data.elapsedMs} ms`);
    } catch (e) { setError(e instanceof Error ? e.message : "Analysis failed"); }
    finally { setBusy(false); }
  }
  function download() {
    if (!artwork) return;
    try {
      const url = URL.createObjectURL(createDraftPdf(artwork, proposal));
      const link = document.createElement("a"); link.href = url; link.download = "PackManage_S1_Draft.pdf"; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch { setError("PDF export failed. Your inputs are still available."); }
  }
  return <main style={{ fontFamily: "sans-serif", maxWidth: 1100, margin: "2rem auto", padding: "1rem" }}>
    <h1>PackManage — S1 feasibility</h1>
    <p>Temporary test interface. AI output is unapproved. Only the selected page is analyzed.</p>
    <p>Artwork and email are sent to Google when you analyze. Use public or synthetic test inputs.</p>
    <label>Artwork <input aria-label="Artwork" type="file" accept="application/pdf,image/png,image/jpeg" disabled={busy}
      onChange={e => { const selected = e.target.files?.[0]; if (selected) void load(selected); }} /></label>
    {artwork && <p data-testid="artwork-info">Page {artwork.pageNumber} of {artwork.pageCount}; {artwork.width} × {artwork.height}; extracted text: {artwork.extractedText || "No text layer"}</p>}
    {artwork && artwork.pageCount > 1 && <label>Selected page <select aria-label="Selected page" disabled={busy} value={artwork.pageNumber}
      onChange={e => { if (file) void load(file, Number(e.target.value)); }}>
      {Array.from({ length: artwork.pageCount }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
    </select></label>}
    <p><label>Change request<br /><textarea aria-label="Change request" rows={5} cols={90} value={email} disabled={busy}
      onChange={e => { setEmail(e.target.value); setProposal(null); setResult(""); }} /></label></p>
    <button disabled={busy || !artwork || !email.trim()} onClick={() => void analyze()}>Analyze with Gemini</button>{" "}
    <button disabled={busy || !artwork} onClick={download}>Export test draft PDF</button>
    {busy && <p role="status">Processing…</p>}
    {error && <p role="alert">{error}</p>}
    {result && <p>{result}</p>}
    {artwork && <div style={{ position: "relative", width: "100%" }}>
      {/* Native image preserves local data URL and the exact overlay rectangle. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="Original selected artwork page" src={artwork.previewUrl} style={{ width: "100%", display: "block" }} />
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
        {proposal?.revisions.map(r => validBox(r.boundingBox) && <g key={r.id}>
          <rect x={r.boundingBox[1]} y={r.boundingBox[0]} width={r.boundingBox[3] - r.boundingBox[1]} height={r.boundingBox[2] - r.boundingBox[0]} fill="none" stroke="red" strokeWidth={2} />
          <text x={r.boundingBox[1]} y={Math.max(14, r.boundingBox[0] - 3)} fill="red" fontSize={14}>{r.id}</text>
        </g>)}
      </svg>
    </div>}
    {proposal && <pre data-testid="proposal" style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(proposal, null, 2)}</pre>}
  </main>;
}
