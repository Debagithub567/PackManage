"use client";

import { useState } from "react";
import type { Conflict } from "../../lib/contracts";
import type { WorkspaceActions } from "../../lib/frontend";

export interface ConflictPanelProps {
  conflicts: readonly Conflict[];
  onResolve: WorkspaceActions["resolveConflict"];
  onSelectRevision: WorkspaceActions["selectRevision"];
  disabled?: boolean;
}
function ConflictItem({ conflict, onResolve, onSelectRevision, disabled }: Omit<ConflictPanelProps, "conflicts"> & { conflict: Conflict }) {
  const [note, setNote] = useState(conflict.resolutionNote);
  return <article id={`review-${conflict.id}`} data-conflict-id={conflict.id} style={{ border: "1px solid #9ca3af", padding: 12 }}>
    <h3>{conflict.id}: {conflict.description}</h3>
    <p>{conflict.blocking ? "Blocking" : "Nonblocking"} · {conflict.resolutionNote ? "Resolved" : "Unresolved"}</p>
    <p>Related revisions: {conflict.revisionIds.map(id => <button key={id} disabled={disabled} onClick={() => onSelectRevision(id)}>{id}</button>)}</p>
    <p>Resolution: {conflict.resolutionNote || "No resolution recorded"}</p>
    <label>Resolution for {conflict.id}<br /><textarea aria-label={`Resolution for ${conflict.id}`} value={note} disabled={disabled} onChange={e => setNote(e.target.value)} rows={2} style={{ width: "100%" }} /></label>
    <button disabled={disabled || !note.trim()} onClick={() => onResolve(conflict.id, note)}>Resolve conflict</button>
    <p>Related revisions return to pending for fresh review.</p>
  </article>;
}
export function ConflictPanel({ conflicts, ...props }: ConflictPanelProps) {
  return <section aria-label="Conflicts"><h2>Conflicts</h2>
    {conflicts.map(conflict => <ConflictItem key={`${conflict.id}:${conflict.resolutionNote}`} conflict={conflict} {...props} />)}
    {!conflicts.length && <p>No conflicts reported. Authorized future dependencies are listed separately.</p>}
  </section>;
}
