"use client";

import type { WorkspaceActions, WorkspaceView } from "../../lib/frontend";
export interface FinalizationPanelProps {
  view: Pick<WorkspaceView, "blockers" | "finalized" | "screen">;
  actions: Pick<WorkspaceActions, "finalize" | "openPackage" | "backToReview" | "selectRevision">;
  disabled?: boolean;
}
export function FinalizationPanel({ view, actions, disabled }: FinalizationPanelProps) {
  return <section aria-label="Package finalization">
    <h2>Package finalization</h2>
    <p data-testid="finalization-status">{view.finalized ? "Finalized — approved package ready for S6 export" : "Draft — explicit finalization required"}</p>
    {!!view.blockers.length ? <><p>Resolve all blockers before finalizing:</p>
      <ul data-testid="finalization-blockers">{view.blockers.map((blocker, index) => <li key={`${blocker.entityId}:${index}`}>
        <a href={`#review-${blocker.entityId}`} onClick={() => actions.selectRevision(blocker.entityId)}>{blocker.entityId}</a>: {blocker.message}
      </li>)}</ul></> : <p>{view.finalized ? "All blocking items resolved. Review is finalized." : "No blocking items. Review the package and explicitly finalize it."}</p>}
    <button disabled={disabled || view.finalized} onClick={actions.finalize}>Finalize approved package</button>{" "}
    <button disabled={disabled} onClick={actions.openPackage}>Prepare draft package</button>{" "}
    {view.screen === "package" && <button disabled={disabled} onClick={actions.backToReview}>Return to review</button>}
    {view.screen === "package" && <p>Package preparation: {view.finalized ? "approved" : "draft"}. Final PDF generation is planned for S6.</p>}
    <p>Material review changes invalidate finalization. Rejected proposals are excluded from approved designer instructions.</p>
  </section>;
}
