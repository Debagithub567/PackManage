import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import type { ProcessedArtwork } from "./artwork";
import { validBox, type Proposal } from "./schema";

export function createDraftPdf(artwork: ProcessedArtwork, proposal: Proposal | null): Blob {
  const pdf = new jsPDF({ orientation: "landscape" });
  pdf.setFontSize(16);
  pdf.text("PackManage - S1 feasibility draft", 12, 15);
  pdf.setFontSize(10);
  pdf.text(`NOT APPROVED - page ${artwork.pageNumber} of ${artwork.pageCount} only`, 12, 23);
  const scale = Math.min(270 / artwork.width, 165 / artwork.height);
  const width = artwork.width * scale;
  const height = artwork.height * scale;
  pdf.addImage(artwork.previewUrl, "JPEG", 12, 32, width, height);
  for (const revision of proposal?.revisions ?? []) {
    if (!validBox(revision.boundingBox)) continue;
    const [top, left, bottom, right] = revision.boundingBox;
    pdf.setDrawColor(200, 40, 30);
    pdf.rect(12 + left / 1000 * width, 32 + top / 1000 * height,
      (right - left) / 1000 * width, (bottom - top) / 1000 * height);
    pdf.text(revision.id, 12 + left / 1000 * width, 31 + top / 1000 * height);
  }
  pdf.addPage();
  pdf.text("DRAFT - AI proposals require human review", 12, 12);
  autoTable(pdf, {
    startY: 20,
    head: [["ID", "Element", "Current", "Proposed", "Reason", "Source"]],
    body: (proposal?.revisions ?? []).map(r => [r.id, r.element, r.currentValue ?? "Unknown",
      r.newValue ?? (r.operation === "remove" ? "Remove" : "Unresolved"), r.reason, r.sourceQuote]),
    styles: { fontSize: 9, overflow: "linebreak" },
    margin: 12,
  });
  return pdf.output("blob");
}
