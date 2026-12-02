"use client";
import { useState } from "react";
import type { FrontendProps } from "../../../lib/frontend";
import { numberRevisions } from "../../../lib/artwork/annotations";
import { isApproved } from "../../../lib/workspace";
import { EvidencePanel } from "../../../components/review/EvidencePanel";
import { ArtworkCanvas } from "../shared/ArtworkCanvas";
import { Badge } from "../shared/UI";
import { RevisionCard } from "./RevisionCard";
import { ConflictCard, ProtectedPanel, QuestionCard } from "./ReviewPanels";

export function ReviewWorkspace({ view, actions, onInputs }: FrontendProps & { onInputs(): void }) {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const busy = view.isUploading || view.isAnalyzing || view.isExporting;
  const { analysis, artwork, summary } = view;
  if (!analysis || !artwork) return null;
  const numbers = numberRevisions(analysis.revisions);
  const selected = analysis.revisions.find(r => r.id === view.selectedRevisionId) ?? null;
  function select(id: string) { setFilter("All"); setSearch(""); actions.selectRevision(id); }
  function focusBlocker(id: string) {
    const related = analysis!.clarifications.find(q => q.id === id)?.revisionIds[0]
      || analysis!.conflicts.find(c => c.id === id)?.revisionIds[0];
    if (analysis!.revisions.some(r => r.id === id)) select(id);
    else if (related) select(related);
    requestAnimationFrame(() => document.getElementById(`review-${id}`)?.scrollIntoView({ block: "nearest" }));
  }
  function blockerLabel(id: string) {
    return analysis!.revisions.find(r => r.id === id)?.element
      || analysis!.clarifications.find(q => q.id === id)?.question
      || analysis!.conflicts.find(c => c.id === id)?.description
      || analysis!.protectedElements.find(p => p.id === id)?.element || "Designer brief";
  }
  const visible = analysis.revisions.filter(r =>
    (filter === "All" || r.kind === filter.toLowerCase() || r.status === filter.toLowerCase()
      || (filter === "Approved" && isApproved(r)) || (filter === "Removed" && r.status === "rejected")
      || (filter === "Questions" && analysis.clarifications.some(q => q.revisionIds.includes(r.id)))
      || (filter === "Conflicts" && analysis.conflicts.some(c => c.revisionIds.includes(r.id))))
    && [r.element, r.currentValue, r.newValue, r.location.description].join(" ").toLowerCase().includes(search.toLowerCase()));
  function blockerLink(b: typeof view.blockers[number], i: number) {
    return <li key={i}><button className="blocker-link" disabled={busy} onClick={() => focusBlocker(b.entityId)}>
      <strong>{blockerLabel(b.entityId)}</strong>{" — "}{b.message === "Review this proposed revision."
        ? "Approve or remove this issue." : b.message}
    </button></li>;
  }
  return <div className="shell">
    <div className="heading row between"><div>
      <div className="eyebrow">Artwork review</div><h1>{analysis.productName || "Artwork revision"}</h1><p className="small">{artwork.fileName}</p>
    </div><div className="row"><Badge tone={view.finalized ? "good" : ""}>{view.finalized ? "Approved" : "Draft"}</Badge>
      <button className="quiet" disabled={busy} onClick={onInputs}>Back to inputs</button></div></div>
    <section className="summary" aria-label="Review summary">
      <span><b>{summary?.approved ?? 0}</b> Approved</span><span><b>{summary?.pending ?? 0}</b> Pending</span><span><b>{summary?.rejected ?? 0}</b> Removed</span>
    </section>
    <div className="review-grid">
      <ArtworkCanvas view={view} actions={{ ...actions, selectRevision: select }} />
      <section className="inspector panel" aria-label="Revision inspector">
        <div className="panel-head"><strong>Issues</strong></div>
        <div className="filters"><input aria-label="Search revisions" type="search" placeholder="Search issues" value={search} onChange={e => setSearch(e.target.value)} />
          <select aria-label="Filter revisions" value={filter} onChange={e => setFilter(e.target.value)}>
            {["All", "Direct", "Indirect", "Questions", "Conflicts", "Pending", "Approved", "Removed"].map(f => <option key={f}>{f}</option>)}
          </select></div>
        <div className="list">{visible.map(r => <RevisionCard key={r.id} revision={r} number={numbers[r.id]} selected={r.id === view.selectedRevisionId}
          onSelect={() => actions.selectRevision(r.id)} view={view} actions={actions} />)}
          {!visible.length && <p className="empty">No issues match these filters.</p>}</div>
      </section>
    </div>
    {analysis.clarifications.filter(q => !q.revisionIds.length).map(q => <QuestionCard key={`${q.id}:${q.answer}`} question={q} view={view} actions={actions} onSelect={select} />)}
    {analysis.conflicts.filter(c => !c.revisionIds.length).map(c => <ConflictCard key={`${c.id}:${c.resolutionNote}`} conflict={c} view={view} actions={actions} onSelect={select} />)}
    <section className="panel pad stack review-footer" aria-label="Do not change"><h2>DO NOT CHANGE</h2><ProtectedPanel view={view} actions={actions} /></section>
    <section className="review-footer panel">
      <div className="row between"><div><strong>{summary?.approved ?? 0} approved · {summary?.rejected ?? 0} removed · {summary?.pending ?? 0} pending</strong>
        <p className="small">{view.blockers.length ? "Complete the remaining review to generate the designer brief." : "Ready: generate the annotated artwork and written designer brief."}</p>
        {view.blockers.length > 0 && <><ul className="blockers">{view.blockers.slice(0, 3).map(blockerLink)}</ul>
          {view.blockers.length > 3 && <details><summary className="small">{view.blockers.length - 3} more review items</summary><ul className="blockers">{view.blockers.slice(3).map(blockerLink)}</ul></details>}</>}
      </div><div className="row"><button className="quiet" disabled={busy} onClick={actions.openPackage}>Preview draft</button>
        <button className="primary" disabled={busy || view.blockers.length > 0} onClick={actions.finalize}>Generate designer brief</button></div></div>
    </section>
    {!!analysis.warnings.length && <details className="notice warn"><summary>Analysis notes</summary><ul>{analysis.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></details>}
    <details className="notice source-panel"><summary>Original request and source references</summary>
      <EvidencePanel email={view.email} revision={selected} clarifications={analysis.clarifications} />
    </details>
    <details className="notice"><summary>Reanalyze with recorded answers</summary><p className="small">Successful reanalysis replaces proposals and resets review decisions. Failure preserves your review.</p>
      <button disabled={busy} onClick={() => { if (window.confirm("Replace proposals and reset review decisions using the recorded answers?")) void actions.analyze(); }}>Reanalyze artwork</button>
    </details>
  </div>;
}
