"use client";
import { useState } from "react";
import type { FrontendProps } from "../../../lib/frontend";
import type { Revision } from "../../../lib/contracts";
import { boxSchema } from "../../../lib/contracts";
import { generationAnalysis, isApproved, meaningfulLocation, preservationInstruction } from "../../../lib/workspace";
import { ArtworkCanvas } from "../shared/ArtworkCanvas";
import { Badge } from "../shared/UI";

export function ReviewWorkspace({ view, actions, onInputs }: FrontendProps & { onInputs(): void }) {
  const { analysis, artwork } = view;
  if (!analysis || !artwork) return null;
  const index = Math.max(0, analysis.revisions.findIndex(r => r.id === view.selectedRevisionId));
  const issue = analysis.revisions[index];
  const busy = view.isAnalyzing || view.isUploading || view.isExporting;
  const approved = analysis.revisions.filter(isApproved).length;
  const deleted = analysis.revisions.filter(r => r.status === "rejected").length;
  const resolved = approved + deleted;
  const preservation = generationAnalysis(analysis).protectedElements.filter(p => p.status === "confirmed");
  const blocker = view.blockers.find(b => b.entityId !== "workspace") ?? view.blockers[0];
  function go(direction: number) { const r = analysis!.revisions[index + direction]; if (r) actions.selectRevision(r.id); }
  function focusRemaining() {
    const related = analysis!.revisions.find(r => r.id === blocker?.entityId)
      ?? analysis!.revisions.find(r => analysis!.clarifications.find(q => q.id === blocker?.entityId)?.revisionIds.includes(r.id)
        || analysis!.conflicts.find(c => c.id === blocker?.entityId)?.revisionIds.includes(r.id));
    if (related) actions.selectRevision(related.id);
  }
  return <div className="shell focused-review">
    <div className="heading row between"><div><div className="eyebrow">Artwork review</div><h1>{analysis.productName || "Artwork revision"}</h1></div>
      <button className="quiet" disabled={busy} onClick={onInputs}>Back to inputs</button></div>
    <div className="review-grid">
      <ArtworkCanvas view={view} actions={actions} />
      <section className="inspector panel active-issue" aria-label="Active issue">
        {issue ? <Issue key={`${issue.id}:${issue.reviewNote}:${issue.status}`} issue={issue} number={index + 1} total={analysis.revisions.length} view={view} actions={actions} />
          : <p>No changes were identified. Return to inputs to review your request.</p>}
        <div className="row between issue-navigation"><button disabled={busy || index <= 0} onClick={() => go(-1)}>Previous</button>
          <button disabled={busy || index >= analysis.revisions.length - 1} onClick={() => go(1)}>Next</button></div>
      </section>
    </div>
    <section className="panel review-footer">
      <div className="row between"><div><strong>{resolved} of {analysis.revisions.length} issues resolved</strong>
        <p className="small">{approved} approved · {deleted} deleted</p></div>
        <button className="primary" disabled={busy || view.blockers.length > 0} onClick={actions.finalize}>Generate designer brief</button></div>
      <progress aria-label="Review progress" max={Math.max(1, analysis.revisions.length)} value={resolved} />
      {blocker && <button className="blocker-link small" disabled={busy} onClick={focusRemaining}>
        {analysis.revisions.some(r => r.id === blocker.entityId && r.status === "pending") ? "Review the next pending issue to continue." : blocker.entityId === "workspace" ? "Approve at least one issue to generate the brief." : "Complete the highlighted issue’s answer or location before generating."}
      </button>}
      <details className="preservation-summary"><summary className="small">DO NOT CHANGE — {preservationInstruction}</summary>
        <p className="small">Generating the brief confirms these preservation instructions.</p>
        {preservation.map(p => <label className="stack small" key={`${p.id}:${p.reason}`}>{p.element}
          <textarea aria-label={`Preserve ${p.element}`} rows={2} defaultValue={p.reason} disabled={busy}
            onBlur={e => { if (e.target.value !== p.reason) actions.reviewProtection(p.id, "pending", { element: p.element, reason: e.target.value }); }} /></label>)}
      </details>
    </section>
  </div>;
}
function Issue({ issue: r, number, total, view, actions }: FrontendProps & { issue: Revision; number: number; total: number }) {
  const [comment, setComment] = useState(r.reviewNote);
  const [pageNumber, setPageNumber] = useState(r.location.pageNumber ?? view.artwork!.pages[0].pageNumber);
  const [description, setDescription] = useState(meaningfulLocation(r.location.description) ? r.location.description : "");
  const [correctLocation, setCorrectLocation] = useState(false);
  const busy = view.isAnalyzing || view.isUploading || view.isExporting;
  const hasBox = view.artwork!.pages.some(p => p.pageNumber === r.location.pageNumber) && boxSchema.safeParse(r.location.boundingBox).success;
  const needsLocation = correctLocation || (!hasBox && !(r.location.status === "user_verified" && meaningfulLocation(r.location.description)));
  const questions = view.analysis!.clarifications.filter(q => q.blocking && q.resolution !== "resolved" && (q.revisionIds.includes(r.id) || r.clarificationIds.includes(q.id)));
  const conflicts = view.analysis!.conflicts.filter(c => c.blocking && !c.resolutionNote.trim() && c.revisionIds.includes(r.id));
  const instruction = r.operation === "replace" && r.newValue ? `Change ${r.currentValue || r.element} to ${r.newValue}.` : r.instruction;
  return <div data-active-issue={r.id} className="issue-content">
    <div className="row between"><span className="eyebrow">Issue {number} of {total}</span><Badge tone={isApproved(r) ? "good" : ""}>{isApproved(r) ? "Approved" : r.status === "rejected" ? "Deleted" : "Pending"}</Badge></div>
    <h2>{r.element}</h2><p className="issue-instruction">{instruction}</p>
    {(questions.length > 0 || conflicts.length > 0) && <div className="notice issue-questions">{questions.map(q => <p key={q.id}>{q.question}</p>)}{conflicts.map(c => <p key={c.id}>{c.description}</p>)}</div>}
    {needsLocation ? <div className="inline-location">
      <p className="small">Location not found. Confirm where this change belongs.</p>
      <label className="small">Page <select aria-label="Location page" value={pageNumber} disabled={busy} onChange={e => setPageNumber(Number(e.target.value))}>{view.artwork!.pages.map(p => <option value={p.pageNumber} key={p.pageNumber}>{p.pageNumber}</option>)}</select></label>
      <input aria-label="Where on this page?" placeholder="For example: front panel, below the product name" value={description} disabled={busy} onChange={e => setDescription(e.target.value)} />
    </div> : <button className="quiet small location-correction" disabled={busy} onClick={() => setCorrectLocation(true)}>Location incorrect?</button>}
    <label className="stack small">{questions.length || conflicts.length ? "Manager comment / answer" : "Manager comment (optional)"}
      <textarea aria-label="Manager comment" rows={3} value={comment} disabled={busy} onChange={e => setComment(e.target.value)} /></label>
    {view.error && <p className="error small" role="alert">{view.error}</p>}
    <div className="row issue-actions"><button className="primary" disabled={busy} onClick={() => actions.reviewIssue(r.id, "approve", comment, needsLocation ? { pageNumber, description } : undefined)}>Approve</button>
      <button disabled={busy} onClick={() => actions.reviewIssue(r.id, "delete", comment)}>Delete issue</button></div>
    <small>{r.operation === "add" && hasBox ? "Proposed placement — Approve confirms this region and the instruction." : "Approve confirms the instruction and its displayed location."}</small>
  </div>;
}
