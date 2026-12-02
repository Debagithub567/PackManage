"use client";

import { useEffect, useRef } from "react";
import type { Revision } from "../../lib/contracts";
import type { MarkerNumbers } from "../../lib/artwork/annotations";

export interface RevisionListProps {
  revisions: readonly Revision[];
  markerNumbers: MarkerNumbers;
  selectedRevisionId: string | null;
  onSelectRevision(id: string): void;
  disabled?: boolean;
}

export function RevisionList({ revisions, markerNumbers, selectedRevisionId, onSelectRevision, disabled }: RevisionListProps) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    Array.from(list.current?.querySelectorAll<HTMLButtonElement>("[data-revision-card]") ?? [])
      .find(node => node.dataset.revisionCard === selectedRevisionId)?.scrollIntoView({ block: "nearest" });
  }, [selectedRevisionId]);
  return <div style={{ maxHeight: "65vh", overflow: "auto" }} aria-label="Revision list">
    <ul ref={list} style={{ listStyle: "none", padding: 0, margin: 0 }}>
      {revisions.map(revision => <li key={revision.id} style={{ marginBottom: 8 }}>
        <button disabled={disabled} data-revision-card={revision.id} data-marker-number={markerNumbers[revision.id]}
          aria-pressed={revision.id === selectedRevisionId} onClick={() => onSelectRevision(revision.id)}
          style={{ width: "100%", textAlign: "left", padding: 12, border: revision.id === selectedRevisionId ? "2px solid #111827" : "1px solid #9ca3af", background: revision.id === selectedRevisionId ? "#e5e7eb" : "white", color: "#111827" }}>
          <strong>{markerNumbers[revision.id]}. {revision.element}</strong><br />
          {revision.id} · {revision.kind} · {revision.status}<br />
          Page {revision.location.pageNumber ?? "unknown"}: {revision.location.description || "Location needs review"}<br />
          Location: {revision.location.status}{!revision.location.boundingBox && " — no box"}<br />
          {revision.currentValue ?? "Unknown"} → {revision.newValue ?? "Unresolved / removal"}
        </button>
      </li>)}
    </ul>
    {!revisions.length && <p>No revisions match this view.</p>}
  </div>;
}
