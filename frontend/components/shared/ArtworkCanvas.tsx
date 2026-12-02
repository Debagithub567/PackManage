"use client";
import { useEffect, useRef, useState } from "react";
import type { FrontendProps } from "../../../lib/frontend";
import { numberRevisions } from "../../../lib/artwork/annotations";
import { AnnotationOverlay } from "../../../components/artwork/AnnotationOverlay";
import {
  packageRevisions,
  type ExportMode,
} from "../../../lib/export/package-data";
import { Badge } from "./UI";

export function ArtworkCanvas({
  view,
  actions,
  packageMode,
}: FrontendProps & { packageMode?: ExportMode }) {
  const [zoom, setZoom] = useState(1);
  const [failed, setFailed] = useState<string | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 500, height: 480 });
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setSize({ width: Math.max(1, element.clientWidth - 32), height: Math.max(1, element.clientHeight - 32) }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const artwork = view.artwork;
  if (!artwork) return null;
  const page = artwork.pages.find(
    (p) => p.pageNumber === view.selectedPageNumber,
  );
  const index = artwork.pages.findIndex(
    (p) => p.pageNumber === view.selectedPageNumber,
  );
  const revisions = view.analysis?.revisions ?? [];
  const selected = revisions.find((r) => r.id === view.selectedRevisionId);
  const busy = view.isUploading || view.isAnalyzing || view.isExporting;
  return (
    <section className="viewer panel" aria-label="Artwork viewer">
      <div className="row between panel-head">
        <strong>Original artwork</strong>
        <Badge>
          {artwork.pages.length} selected{" "}
          {artwork.pages.length === 1 ? "page" : "pages"}
        </Badge>
      </div>
      {selected?.location.pageNumber &&
        !artwork.pages.some(
          (p) => p.pageNumber === selected.location.pageNumber,
        ) && (
          <p className="warn small">
            The selected revision refers to page {selected.location.pageNumber},
            outside the selected pages. Verify a textual location on a loaded
            page.
          </p>
        )}
      <div className="viewer-stage" ref={stage}>
        <div className="stage-align">
          {!page || !page.previewUrl || page.width <= 0 || page.height <= 0 ? (
            <p role="alert">Choose an available artwork page.</p>
          ) : failed === page.previewUrl ? (
            <div role="alert">
              Artwork preview could not load.{" "}
              <button onClick={() => setFailed(null)}>Retry preview</button>
            </div>
          ) : (
            <div
              className="stage-content"
              style={{
                width: page ? Math.min(size.width, size.height * page.width / page.height) * zoom : size.width,
                aspectRatio: `${page.width}/${page.height}`,
                position: "relative",
              }}
            >
              <img
                src={page.previewUrl}
                alt={`Original artwork page ${page.pageNumber}`}
                width={page.width}
                height={page.height}
                onError={() => setFailed(page.previewUrl)}
                style={{ width: "100%", height: "100%", display: "block" }}
              />
              {view.showAnnotations && (
                <AnnotationOverlay
                  page={page}
                  revisions={
                    packageMode && view.analysis
                      ? packageRevisions(view.analysis, packageMode)
                      : revisions
                  }
                  markerNumbers={numberRevisions(revisions)}
                  selectedRevisionId={view.selectedRevisionId}
                  onSelectRevision={actions.selectRevision}
                  disabled={busy}
                />
              )}
            </div>
          )}
        </div>
      </div>
      <div className="row between canvas-controls">
        <div className="row toolbar">
          <button
            aria-label="Previous page"
            disabled={busy || index <= 0}
            onClick={() =>
              actions.selectPage(artwork.pages[index - 1].pageNumber)
            }
          >
            ‹
          </button>
          <label className="small">
            Page{" "}
            <select
              aria-label="Artwork page"
              value={page?.pageNumber ?? ""}
              disabled={busy}
              onChange={(e) => actions.selectPage(Number(e.target.value))}
            >
              {!page && <option value="">Select</option>}
              {artwork.pages.map((p) => (
                <option key={p.pageNumber} value={p.pageNumber}>
                  {p.pageNumber}
                </option>
              ))}
            </select>{" "}
            of {artwork.totalPages}
          </label>
          <button
            aria-label="Next page"
            disabled={busy || index < 0 || index === artwork.pages.length - 1}
            onClick={() =>
              actions.selectPage(artwork.pages[index + 1].pageNumber)
            }
          >
            ›
          </button>
        </div>
        <div className="row toolbar">
          <button
            aria-label="Zoom out"
            disabled={busy || zoom <= 0.5}
            onClick={() => setZoom((v) => Math.max(0.5, v - 0.25))}
          >
            −
          </button>
          <output className="small">{Math.round(zoom * 100)}%</output>
          <button
            aria-label="Zoom in"
            disabled={busy || zoom >= 3}
            onClick={() => setZoom((v) => Math.min(3, v + 0.25))}
          >
            +
          </button>
          <button disabled={busy} onClick={() => setZoom(1)}>
            Fit
          </button>
          <button
            disabled={busy}
            aria-pressed={view.showAnnotations}
            onClick={actions.toggleAnnotations}
          >
            {view.showAnnotations ? "Hide marks" : "Show marks"}
          </button>
        </div>
      </div>
    </section>
  );
}
