"use client";

import { useState } from "react";
import type { ArtworkDocument, Revision } from "../../lib/contracts";
import type { MarkerNumbers } from "../../lib/artwork/annotations";
import { AnnotationOverlay } from "./AnnotationOverlay";

export interface ArtworkViewerProps {
  artwork: ArtworkDocument;
  revisions: readonly Revision[];
  markerNumbers: MarkerNumbers;
  selectedPageNumber: number;
  selectedRevisionId: string | null;
  showAnnotations: boolean;
  onSelectRevision(id: string): void;
  onSelectPage(pageNumber: number): void;
  onToggleAnnotations(): void;
  disabled?: boolean;
  className?: string;
}

export function ArtworkViewer(props: ArtworkViewerProps) {
  const { artwork, revisions, markerNumbers, selectedPageNumber, selectedRevisionId, showAnnotations, disabled } = props;
  const [zoom, setZoom] = useState(1);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const page = artwork.pages.find(p => p.pageNumber === selectedPageNumber);
  const index = artwork.pages.findIndex(p => p.pageNumber === selectedPageNumber);
  const selected = revisions.find(r => r.id === selectedRevisionId);
  const available = page && page.previewUrl && Number.isFinite(page.width) && Number.isFinite(page.height) && page.width > 0 && page.height > 0;
  return <section className={props.className} aria-label="Artwork viewer" style={{ minWidth: 0 }}>
    <div role="toolbar" aria-label="Artwork controls" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
      <button disabled={disabled || zoom <= 0.5} onClick={() => setZoom(value => Math.max(0.5, value - 0.25))}>Zoom out</button>
      <output aria-label="Zoom level">{Math.round(zoom * 100)}%</output>
      <button disabled={disabled || zoom >= 3} onClick={() => setZoom(value => Math.min(3, value + 0.25))}>Zoom in</button>
      <button disabled={disabled} onClick={() => setZoom(1)}>Fit to width</button>
      <button disabled={disabled} aria-pressed={showAnnotations} onClick={props.onToggleAnnotations}>{showAnnotations ? "Hide annotations" : "Show annotations"}</button>
    </div>
    <nav aria-label="Selected artwork pages" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
      <button disabled={disabled || index <= 0} onClick={() => props.onSelectPage(artwork.pages[index - 1].pageNumber)}>Previous page</button>
      <label>Artwork page <select aria-label="Artwork page" value={page?.pageNumber ?? ""} disabled={disabled} onChange={e => props.onSelectPage(Number(e.target.value))}>
        {!page && <option value="">Choose selected page</option>}
        {artwork.pages.map(p => <option key={p.pageNumber} value={p.pageNumber}>Page {p.pageNumber}</option>)}
      </select></label>
      <span>of {artwork.totalPages} original pages</span>
      <button disabled={disabled || index < 0 || index >= artwork.pages.length - 1} onClick={() => props.onSelectPage(artwork.pages[index + 1].pageNumber)}>Next page</button>
    </nav>
    {selected?.location.pageNumber != null && !artwork.pages.some(p => p.pageNumber === selected.location.pageNumber) &&
      <p role="status">This revision refers to page {selected.location.pageNumber}, outside the selected artwork pages. Verify a location on an available page.</p>}
    <div data-testid="artwork-viewport" style={{ height: "min(65vh, 700px)", minHeight: 260, overflow: "auto", border: "1px solid #9ca3af", position: "relative", padding: 0 }}>
      {!available ? <p role="alert">Artwork preview is unavailable. Choose an available page or upload the artwork again.</p>
        : failedUrl === page.previewUrl ? <div role="alert">Artwork preview could not load. <button onClick={() => setFailedUrl(null)}>Retry preview</button></div>
        : <div data-testid="artwork-stage" style={{ position: "relative", width: `${zoom * 100}%`, aspectRatio: `${page.width} / ${page.height}` }}>
          {/* Native image uses the exact preprocessed local preview. No optimization or letterboxing. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt={`Original selected artwork page ${page.pageNumber}`} src={page.previewUrl} width={page.width} height={page.height}
            onError={() => setFailedUrl(page.previewUrl)} style={{ display: "block", width: "100%", height: "100%", position: "absolute", inset: 0 }} />
          {showAnnotations && <AnnotationOverlay page={page} revisions={revisions} markerNumbers={markerNumbers}
            selectedRevisionId={selectedRevisionId} onSelectRevision={props.onSelectRevision} disabled={disabled} />}
        </div>}
    </div>
  </section>;
}
