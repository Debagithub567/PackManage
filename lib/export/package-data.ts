import type { Analysis, ArtworkDocument, ArtworkLocation, Revision, SourceReference } from "../contracts.ts";
import { numberRevisions } from "../artwork/annotations.ts";
import { isApproved } from "../workspace.ts";

export type ExportMode = "draft" | "approved";
export type ExportContent = "complete" | "artwork" | "brief";
export interface PackageInput { artwork: ArtworkDocument; analysis: Analysis; mode: ExportMode; content?: ExportContent }
export function packageRevisions(analysis: Analysis, mode: ExportMode) {
  return analysis.revisions.filter(r => r.status !== "rejected" && (mode === "draft" || isApproved(r)));
}
export function packageDependencies(analysis: Analysis, mode: ExportMode) {
  const included = new Set(packageRevisions(analysis, mode).map(r => r.id));
  return analysis.dependencies.filter(d => mode === "draft" || !d.revisionIds.length || d.revisionIds.some(id => included.has(id)));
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
    `${r.operation.toUpperCase()} · ${isApproved(r) ? "APPROVED" : "UNAPPROVED PROPOSAL"} (${r.status})\n${r.instruction}`,
    sourceText(r.sources), r.reviewNote || "—",
  ]);
}
export function packageFilename(productName: string | null, mode: ExportMode, content: ExportContent = "complete") {
  const product = (productName || "Artwork").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "Artwork";
  return `PackManage-${product}-${mode === "draft" ? "Draft" : "Approved"}${content === "complete" ? "" : content === "artwork" ? "-Annotated-Artwork" : "-Designer-Brief"}.pdf`;
}
