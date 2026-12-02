"use client";

import { useEffect, useState } from "react";
import { meaningfulLocation } from "../../lib/workspace";
import { boxSchema } from "../../lib/contracts";
import type { ArtworkPage, Revision } from "../../lib/contracts";
import type { WorkspaceActions } from "../../lib/frontend";

export interface LocationReviewProps {
  revision: Revision | null;
  pages: readonly ArtworkPage[];
  onVerify: WorkspaceActions["verifyLocation"];
  onFlag: WorkspaceActions["flagLocation"];
  disabled?: boolean;
}

export function LocationReview({ revision, pages, onVerify, onFlag, disabled }: LocationReviewProps) {
  const [description, setDescription] = useState("");
  const [pageNumber, setPageNumber] = useState(0);
  useEffect(() => {
    setDescription(revision?.location.description ?? "");
    setPageNumber(pages.find(p => p.pageNumber === revision?.location.pageNumber)?.pageNumber ?? pages[0]?.pageNumber ?? 0);
  }, [revision?.id, revision?.location.description, revision?.location.pageNumber, pages]);
  if (!revision) return <p>Select a revision to inspect its location.</p>;
  const validPage = pages.some(p => p.pageNumber === revision.location.pageNumber);
  const validBox = validPage && boxSchema.safeParse(revision.location.boundingBox).success;
  return <section aria-label="Location verification" style={{ padding: 12, border: "1px solid #9ca3af", marginTop: 12 }}>
    <strong>{revision.id}: location verification</strong>
    <p data-testid="location-status">Location: {revision.location.status}</p>
    <p>{revision.location.description || "No location description supplied."}</p>
    {!validBox && <p>No usable box on a selected page. Verify a page-specific description instead.</p>}
    <button disabled={disabled || !validBox} onClick={() => onVerify(revision.id, revision.location.pageNumber!)}>Confirm box location</button>{" "}
    <button disabled={disabled} onClick={() => onFlag(revision.id)}>Flag incorrect location</button>
    <form onSubmit={event => { event.preventDefault(); onVerify(revision.id, pageNumber, description.trim()); }}>
      <p><label>Location page <select aria-label="Location page" value={pageNumber} disabled={disabled} onChange={e => setPageNumber(Number(e.target.value))}>
        {pages.map(page => <option value={page.pageNumber} key={page.pageNumber}>Page {page.pageNumber}</option>)}
      </select></label></p>
      <label>Page-specific location description<br /><textarea aria-label="Page-specific location description" value={description} disabled={disabled} rows={3}
        style={{ width: "100%", boxSizing: "border-box" }} onChange={e => setDescription(e.target.value)} /></label>
      <button disabled={disabled || !pageNumber || !meaningfulLocation(description)} type="submit">Verify textual location</button>
      <p>Textual verification clears the proposed box. Verify only an adequate location a designer can find.</p>
    </form>
  </section>;
}
