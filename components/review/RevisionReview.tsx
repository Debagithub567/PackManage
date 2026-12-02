"use client";

import { useState } from "react";
import type { Analysis, Revision, RevisionEdit } from "../../lib/contracts";
import type { WorkspaceActions } from "../../lib/frontend";
import { revisionBlockers } from "../../lib/workspace";

type Decisions = Pick<WorkspaceActions, "acceptRevision" | "saveRevision" | "rejectRevision" | "reopenRevision">;
export interface RevisionReviewProps {
  revision: Revision | null;
  number?: number;
  analysis: Analysis;
  actions: Decisions;
  disabled?: boolean;
}
export interface RevisionEditorProps {
  revision: Revision;
  onSave: WorkspaceActions["saveRevision"];
  disabled?: boolean;
}

export function RevisionEditor({ revision, onSave, disabled }: RevisionEditorProps) {
  const [draft, setDraft] = useState<RevisionEdit>(() => ({ operation: revision.operation,
    newValue: revision.newValue, instruction: revision.instruction, reviewNote: revision.reviewNote }));
  const field = (update: Partial<RevisionEdit>) => setDraft(current => ({ ...current, ...update }));
  return <fieldset disabled={disabled}>
    <legend>Edit instruction</legend>
    <label>Operation <select aria-label="Revision operation" value={draft.operation} onChange={e => field({ operation: e.target.value as RevisionEdit["operation"] })}>
      {["replace", "add", "remove", "review"].map(operation => <option key={operation}>{operation}</option>)}
    </select></label>
    <p><label>Proposed value <input aria-label="Proposed value" value={draft.newValue ?? ""} onChange={e => field({ newValue: e.target.value || null })} /></label></p>
    <p><label>Instruction<br /><textarea aria-label="Revision instruction" value={draft.instruction} onChange={e => field({ instruction: e.target.value })} rows={3} style={{ width: "100%" }} /></label></p>
    <p><label>Review note<br /><textarea aria-label="Revision review note" value={draft.reviewNote} onChange={e => field({ reviewNote: e.target.value })} rows={2} style={{ width: "100%" }} /></label></p>
    <button onClick={() => onSave(revision.id, draft)}>Save without approving</button>{" "}
    <button onClick={() => onSave(revision.id, draft, true)}>Save and approve</button>
  </fieldset>;
}

export function RevisionReview({ revision, number, analysis, actions, disabled }: RevisionReviewProps) {
  const [rejection, setRejection] = useState("");
  if (!revision) return <p>Select a revision to review its instruction.</p>;
  const blockers = revisionBlockers(analysis, revision);
  return <section id={`review-${revision.id}`} aria-label="Revision review" style={{ border: "1px solid #9ca3af", padding: 12 }}>
    <h2>{number}. {revision.element} ({revision.id})</h2>
    <p>{revision.kind} · {revision.elementType} · <strong data-testid="review-status">{revision.status}</strong></p>
    <dl>
      <dt>Current value</dt><dd>{revision.currentValue ?? "Unknown"}</dd>
      <dt>Proposed value</dt><dd>{revision.newValue ?? "No replacement supplied"}</dd>
      <dt>Operation</dt><dd>{revision.operation}</dd><dt>Instruction</dt><dd>{revision.instruction}</dd>
      <dt>Reason</dt><dd>{revision.reason}</dd>
      <dt>Artwork location</dt><dd>Page {revision.location.pageNumber ?? "unknown"}: {revision.location.description}; {revision.location.status}</dd>
      <dt>Human review note</dt><dd>{revision.reviewNote || "No human edits or note recorded"}</dd>
    </dl>
    {!!blockers.length && <div aria-label="Revision approval requirements"><p>Before approval:</p><ul>{blockers.map((b, i) => <li key={i}>{b.message}</li>)}</ul></div>}
    <button disabled={disabled} onClick={() => actions.acceptRevision(revision.id)}>Accept selected proposal</button>{" "}
    <button disabled={disabled} onClick={() => actions.reopenRevision(revision.id)}>Reopen selected proposal</button>
    <p><label>Rejection note <input aria-label="Rejection note" value={rejection} disabled={disabled} onChange={e => setRejection(e.target.value)} /></label>{" "}
      <button disabled={disabled || !rejection.trim()} onClick={() => actions.rejectRevision(revision.id, rejection)}>Reject selected proposal</button></p>
    <RevisionEditor key={JSON.stringify([revision.id, revision.operation, revision.newValue, revision.instruction, revision.reviewNote])}
      revision={revision} onSave={actions.saveRevision} disabled={disabled} />
  </section>;
}
