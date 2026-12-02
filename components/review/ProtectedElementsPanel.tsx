"use client";

import type { ProtectedElement } from "../../lib/contracts";
import type { WorkspaceActions } from "../../lib/frontend";

export interface ProtectedElementsPanelProps {
  elements: readonly ProtectedElement[];
  onReview: WorkspaceActions["reviewProtection"];
  disabled?: boolean;
}
export function ProtectedElementsPanel({ elements, onReview, disabled }: ProtectedElementsPanelProps) {
  return <section aria-label="Protected elements"><h2>Protected elements</h2>
    {elements.map(element => <article id={`review-${element.id}`} data-protection-id={element.id} key={element.id} style={{ border: "1px solid #9ca3af", padding: 12 }}>
      <h3>{element.element}</h3><p>{element.reason}</p>
      <p>Page {element.location.pageNumber ?? "unknown"}: {element.location.description || "Location not supplied"}</p>
      <p>Preservation: {element.status}</p>
      <button disabled={disabled} onClick={() => onReview(element.id, "confirmed")}>Confirm preservation</button>{" "}
      <button disabled={disabled} onClick={() => onReview(element.id, "excluded")}>Exclude preservation</button>
    </article>)}
    {!elements.length && <p>No protected elements proposed.</p>}
  </section>;
}
