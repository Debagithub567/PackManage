"use client";

import { useEffect, useRef, useState } from "react";
import type { ArtworkPage, Revision } from "../../lib/contracts";
import { pageAnnotations, toRectangle, type MarkerNumbers } from "../../lib/artwork/annotations";

export interface AnnotationOverlayProps {
  page: ArtworkPage;
  revisions: readonly Revision[];
  markerNumbers: MarkerNumbers;
  selectedRevisionId: string | null;
  onSelectRevision(id: string): void;
  disabled?: boolean;
}

export function AnnotationOverlay({ page, revisions, markerNumbers, selectedRevisionId, onSelectRevision, disabled }: AnnotationOverlayProps) {
  const svg = useRef<SVGSVGElement>(null);
  const [renderedWidth, setRenderedWidth] = useState(page.width);
  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setRenderedWidth(element.getBoundingClientRect().width || page.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [page.width]);
  useEffect(() => {
    const element = Array.from(svg.current?.querySelectorAll<SVGGElement>("[data-revision-id]") ?? [])
      .find(node => node.dataset.revisionId === selectedRevisionId);
    element?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selectedRevisionId, page.pageNumber]);

  const unit = page.width / renderedWidth;
  const radius = 14 * unit;
  return <svg ref={svg} aria-label="Artwork annotations" viewBox={`0 0 ${page.width} ${page.height}`}
    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", overflow: "hidden" }}>
    {pageAnnotations(revisions, page.pageNumber).map(revision => {
      const rectangle = toRectangle(revision.location.boundingBox!, page.width, page.height);
      const selected = revision.id === selectedRevisionId;
      const verified = revision.location.status !== "unverified";
      const number = markerNumbers[revision.id];
      if (number === undefined) return null;
      const cx = Math.min(page.width - radius, Math.max(radius, rectangle.x + radius));
      const cy = Math.min(page.height - radius, Math.max(radius, rectangle.y - radius));
      return <g key={revision.id} role="button" tabIndex={disabled ? -1 : 0}
        aria-label={`Annotation ${number}: ${revision.element} (${revision.id}), ${verified ? "verified" : "unverified"}`}
        aria-pressed={selected} aria-disabled={disabled} data-revision-id={revision.id}
        data-marker-number={number} data-review-status={revision.status} data-location-status={revision.location.status}
        style={{ pointerEvents: disabled ? "none" : "all", cursor: "pointer", outlineOffset: 3 }}
        onClick={() => onSelectRevision(revision.id)}
        onKeyDown={event => { if (!disabled && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onSelectRevision(revision.id); } }}>
        <title>{`${revision.id}: ${revision.element}; ${revision.location.status}`}</title>
        <rect {...rectangle} fill="none" stroke="white" strokeWidth={selected ? 7 : 5} vectorEffect="non-scaling-stroke" pointerEvents="none" />
        <rect {...rectangle} data-annotation-box={revision.id} fill={selected ? "rgba(0,0,0,0.12)" : "transparent"}
          stroke="#111827" strokeWidth={selected ? 3 : 2} strokeDasharray={verified ? undefined : "6 4"} vectorEffect="non-scaling-stroke" />
        <circle cx={cx} cy={cy} r={radius} fill={selected ? "#111827" : "white"} stroke="#111827" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontSize={14 * unit} fontFamily="sans-serif" fontWeight="bold" fill={selected ? "white" : "#111827"}>{String(number).padStart(2, "0")}</text>
      </g>;
    })}
  </svg>;
}
