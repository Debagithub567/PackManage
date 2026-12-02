import type { Analysis, ArtworkDocument, ArtworkLocation, Revision, SourceReference } from "../contracts.ts";
import { numberRevisions } from "../artwork/annotations.ts";
import { isApproved } from "../workspace.ts";

export type ExportMode = "draft" | "approved";
export interface PackageInput { artwork: ArtworkDocument; analysis: Analysis; mode: ExportMode }
export function packageRevisions(analysis: Analysis, mode: ExportMode) {
  return analysis.revisions.filter(r => r.status !== "rejected" && (mode === "draft" || isApproved(r)));
}
export function pageCoverage(artwork: ArtworkDocument) {
  const selected = artwork.pages.map(p => p.pageNumber);
  const excluded = Array.from({ length: artwork.totalPages }, (_, i) => i + 1).filter(n => !selected.includes(n));
  return { selected, excluded };
}
export function locationText(location: ArtworkLocation) {
  return `Page ${location.pageNumber ?? "unknown"}: ${location.description || "Location not supplied"}\n${location.status}${location.boundingBox ? "" : "; no visual box"}`;
}
export function sourceText(sources: readonly SourceReference[]) {
  return sources.map(s => `${s.type} ${s.referenceId}: "${s.quote}"`).join("\n\n") || "No source supplied";
}
export function replacementText(revision: Revision) {
  return revision.operation === "remove" ? "REMOVE — no replacement required" : revision.newValue ?? (revision.operation === "review" ? "Review instruction; no replacement" : "MISSING — approved value required");
}
export function revisionRows(analysis: Analysis, mode: ExportMode) {
  const numbers = numberRevisions(analysis.revisions);
  return packageRevisions(analysis, mode).map(r => [
    `${String(numbers[r.id]).padStart(2, "0")}\n${r.id}`, `${r.element}\n${r.kind}`, r.currentValue ?? "Unknown",
    replacementText(r), locationText(r.location), r.reason,
    `${r.operation.toUpperCase()} · ${isApproved(r) ? "APPROVED" : "UNAPPROVED PROPOSAL"} (${r.status})\n${r.instruction}\n${r.reviewNote ? `Human note: ${r.reviewNote}` : ""}`,
    sourceText(r.sources),
  ]);
}
export function packageFilename(productName: string | null, mode: ExportMode) {
  const product = (productName || "Artwork").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "Artwork";
  return `PackManage-${product}-${mode === "draft" ? "Draft" : "Approved"}.pdf`;
}
