import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import type { ArtworkPage, Revision } from "../contracts.ts";
import { numberRevisions, pageAnnotations, toRectangle } from "../artwork/annotations.ts";
import { finalizationBlockers, preservationInstruction, reviewSummary } from "../workspace.ts";
import { locationText, packageDependencies, packageRevisions, pageCoverage, revisionRows, sourceText, type PackageInput } from "./package-data.ts";

const margin = 36;
const fontName = "PackManageNoto";

// Font is supplied by the browser service; this generator also runs in offline checks.
export function createDesignerPdf(input: PackageInput, fontBase64: string): Blob {
  const { artwork, analysis, mode, content = "complete" } = input;
  if (!artwork.pages.length) throw new Error("Select artwork pages before exporting.");
  const blockers = finalizationBlockers(analysis);
  if (mode === "approved" && blockers.length) throw new Error("Resolve review blockers before approved export.");
  const revisions = packageRevisions(analysis, mode);
  const numbers = numberRevisions(analysis.revisions);
  const coverage = pageCoverage(artwork);
  if (mode === "approved" && revisions.some(r => !coverage.selected.includes(r.location.pageNumber!))) throw new Error("An approved issue refers to a page outside the selected artwork. Verify it on a selected page before export.");
  const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4", compress: true });
  pdf.addFileToVFS("NotoSans-Regular.ttf", fontBase64);
  pdf.addFont("NotoSans-Regular.ttf", fontName, "normal");
  pdf.setFont(fontName, "normal");
  const metadata = pdf.getFont().metadata as { characterToGlyph?: (code: number) => number };
  if (!metadata.characterToGlyph) throw new Error("PDF font could not load. Please retry export.");
  function checked(value: string) {
    for (const character of value) {
      if ("\n\r\t".includes(character)) continue;
      if (character.codePointAt(0)! > 0xffff || !metadata.characterToGlyph!(character.codePointAt(0)!)) {
        throw new Error(`PDF text contains an unsupported character (${character}, U+${character.codePointAt(0)!.toString(16).toUpperCase()}). Use supported Latin, Greek or Cyrillic text before exporting.`);
      }
    }
    return value.replace(/\t/g, "    ");
  }
  function title(text: string, subtitle = "") {
    pdf.setFontSize(18); pdf.setTextColor(20);
    pdf.text(checked(text), margin, 44);
    if (subtitle) { pdf.setFontSize(9); pdf.text(checked(subtitle), margin, 62); }
  }
  function newSection(text: string, subtitle = "") {
    pdf.addPage("a4", "landscape"); title(text, subtitle);
  }
  function table(head: string[], body: string[][], widths?: number[]) {
    const usable = pdf.internal.pageSize.getWidth() - margin * 2;
    autoTable(pdf, {
      startY: 78, head: [head.map(checked)], body: body.map(row => row.map(checked)),
      margin: { top: 40, bottom: 38, left: margin, right: margin },
      styles: { font: fontName, fontStyle: "normal", fontSize: 9, cellPadding: 6, overflow: "linebreak", valign: "top", lineColor: 210, lineWidth: 0.3 },
      headStyles: { fillColor: [35, 40, 48], textColor: 255, fontStyle: "normal" },
      alternateRowStyles: { fillColor: [246, 247, 248] }, showHead: "everyPage", rowPageBreak: "auto",
      columnStyles: widths ? Object.fromEntries(widths.map((percent, i) => [i, { cellWidth: usable * percent / 100 }])) : {},
    });
  }
  title(content === "artwork" ? "PackManage — Annotated Artwork" : content === "brief" ? "PackManage — Written Designer Brief" : "PackManage — Designer Revision Package", mode === "draft" ? "DRAFT — NOT APPROVED. Pending proposals are not instructions to execute." : "APPROVED — explicitly finalized human-reviewed instructions.");
  const summary = reviewSummary(analysis);
  table(["Package information", "Details"], [
    ["Product", analysis.productName || "Product name not supplied"],
    ["Status", mode.toUpperCase()], ["Original file", artwork.fileName],
    ["Total original document pages", String(artwork.totalPages)],
    ["Selected and analyzed original pages", coverage.selected.join(", ")],
    ["Excluded original pages — NOT analyzed", coverage.excluded.join(", ") || "None"],
    ["Review summary", `${summary.approved} approved; ${summary.pending} pending; ${summary.rejected} rejected. ${summary.direct} direct / ${summary.indirect} indirect proposals.`],
    ["Reading this package", "Numbered artwork markers match the full canonical revision numbering in the brief. Gaps retain rejected or unlocated revision numbers. Artwork is a processed preview; the original file is available separately."],
    ["Textual locations — no visual marker", revisions.filter(r => !r.location.boundingBox).map(r => `${String(numbers[r.id]).padStart(2, "0")}: ${r.element} — ${locationText(r.location)}`).join("\n") || "None"],
    ["Annotation legend", "Dashed outline = unverified location. Solid outline = verified location. Consult each brief row for approval status. A missing box has textual location only."],
  ], [28, 72]);

  if (content !== "brief") for (const page of artwork.pages) {
    if (!Number.isFinite(page.width) || !Number.isFinite(page.height) || page.width <= 0 || page.height <= 0 || !page.previewUrl) throw new Error(`Artwork preview unavailable for original page ${page.pageNumber}. Reload the artwork and retry.`);
    pdf.addPage("a4", page.width > page.height ? "landscape" : "portrait");
    title(`Original artwork — page ${page.pageNumber} of ${artwork.totalPages}`, `${mode.toUpperCase()} | Marker numbers match revision brief; dashed locations are unverified.`);
    const width = pdf.internal.pageSize.getWidth(), height = pdf.internal.pageSize.getHeight();
    const scale = Math.min((width - margin * 2) / page.width, (height - 118) / page.height);
    const imageWidth = page.width * scale, imageHeight = page.height * scale;
    const x = (width - imageWidth) / 2, y = 78;
    try { pdf.addImage(page.previewUrl, page.previewUrl.startsWith("data:image/png") ? "PNG" : "JPEG", x, y, imageWidth, imageHeight); }
    catch { throw new Error(`Could not read artwork preview for original page ${page.pageNumber}. Reload artwork and retry.`); }
    drawAnnotations(page, revisions, x, y, imageWidth, imageHeight);
  }

  if (content !== "artwork") {
    newSection("Structured Revision Brief", mode === "draft" ? "DRAFT — statuses distinguish approved instructions from unapproved proposals." : "APPROVED instructions only. Rejected proposals are excluded.");
    table(["Issue number", "Element", "Current value on artwork", "New value", "Location on artwork", "Reason for change", "Operation / instruction / status", "Source", "Brand manager comments"], revisionRows(analysis, mode), [7, 9, 8, 8, 10, 10, 17, 18, 13]);

    newSection("DO NOT CHANGE", "Confirmed preservation instructions only.");
    const protectedRows = analysis.protectedElements.filter(p => p.status === "confirmed").map(p => [p.element, p.reason, locationText(p.location)]);
    table(["Element", "Reason for preservation", "Artwork location"], [["All unaffected artwork", preservationInstruction, "All selected pages"], ...protectedRows]);

    newSection("Future Dependencies", "Authorized future actions — these are separate from blocking unresolved issues.");
    const dependencies = packageDependencies(analysis, mode).map(d => [d.id, d.description, d.revisionIds.join(", "), d.nextAction, sourceText(d.sources)]);
    table(["ID", "Dependency", "Related revisions", "Next action", "Source"], dependencies.length ? dependencies : [["—", "No future dependencies recorded", "—", "—", "—"]]);

    const outstanding: string[][] = [];
    for (const q of analysis.clarifications.filter(q => (mode === "draft" || q.revisionIds.some(id => revisions.some(r => r.id === id))) && (q.resolution !== "resolved" || q.status !== "answered"))) outstanding.push([q.id, q.blocking ? "BLOCKING question" : "Nonblocking question", `${q.question}\nWhy: ${q.reason}\nRelated: ${q.revisionIds.join(", ")}\nAnswer: ${q.answer || "Missing"}\n${q.status} / ${q.resolution}`]);
    for (const c of analysis.conflicts.filter(c => !c.resolutionNote.trim() && (mode === "draft" || c.revisionIds.some(id => revisions.some(r => r.id === id))))) outstanding.push([c.id, c.blocking ? "BLOCKING conflict" : "Nonblocking conflict", `${c.description}\nRelated: ${c.revisionIds.join(", ")}`]);
    if (mode === "draft") {
      for (const b of blockers) outstanding.push([b.entityId, "Review blocker", b.message]);
      for (const r of revisions) {
        if (r.location.status === "unverified") outstanding.push([r.id, "Unverified location", locationText(r.location)]);
        if (["replace", "add"].includes(r.operation) && !r.newValue?.trim()) outstanding.push([r.id, "Missing replacement", "Approved replacement information is required; do not invent copy."]);
      }
      for (const p of analysis.protectedElements.filter(p => p.status === "pending")) outstanding.push([p.id, "Pending preservation decision", `${p.element}\n${p.reason}\n${locationText(p.location)}`]);
    }
    newSection("Outstanding Information", mode === "draft" ? "DRAFT — unresolved items are not approved instructions." : "Only nonblocking outstanding information may remain in an approved package.");
    table(["Reference", "Status", "Outstanding information"], outstanding.length ? outstanding : [["—", "None", "No outstanding information recorded."]], [13, 23, 64]);

    const decisions = [
      ...analysis.clarifications.filter(q => q.resolution === "resolved").map(q => [q.id, "Resolved clarification", `${q.question}\nAnswer: ${q.answer}`]),
      ...analysis.conflicts.filter(c => c.resolutionNote.trim()).map(c => [c.id, "Resolved conflict", `${c.description}\nResolution: ${c.resolutionNote}`]),
      ...analysis.protectedElements.filter(p => p.status === "excluded").map(p => [p.id, "Excluded preservation — not mandatory", `${p.element}\n${p.reason}`]),
      ...analysis.warnings.map((warning, i) => [`Warning ${i + 1}`, "Analysis warning", warning]),
    ];
    if (decisions.length) { newSection("Review Notes and Resolutions"); table(["Reference", "Decision", "Details"], decisions, [13, 23, 64]); }
    const rejected = analysis.revisions.filter(r => r.status === "rejected");
    if (rejected.length && mode === "draft") {
      newSection("Rejected Proposals — DO NOT EXECUTE", "Context only. These proposals are excluded from artwork annotations and actionable instructions.");
      table(["Revision", "Element", "Rejection reason"], rejected.map(r => [`${String(numbers[r.id]).padStart(2, "0")} / ${r.id}`, r.element, r.reviewNote]));
    }
  }
  const count = pdf.getNumberOfPages();
  for (let i = 1; i <= count; i++) {
    pdf.setPage(i); pdf.setFont(fontName, "normal"); pdf.setFontSize(8); pdf.setTextColor(75);
    const width = pdf.internal.pageSize.getWidth(), height = pdf.internal.pageSize.getHeight();
    pdf.text(`PackManage | ${mode.toUpperCase()}`, margin, height - 18);
    pdf.text(`${i} / ${count}`, width - margin, height - 18, { align: "right" });
  }
  pdf.setProperties({ title: checked(`PackManage ${analysis.productName || "Artwork"} ${mode}`), subject: content === "artwork" ? "Annotated artwork" : content === "brief" ? "Written designer brief" : "Designer revision package", creator: "PackManage" });
  return pdf.output("blob");

  function drawAnnotations(page: ArtworkPage, candidates: Revision[], x: number, y: number, width: number, height: number) {
    for (const revision of pageAnnotations(candidates, page.pageNumber)) {
      const rectangle = toRectangle(revision.location.boundingBox!, width, height);
      pdf.setLineDashPattern(revision.location.status === "unverified" ? [4, 3] : [], 0);
      pdf.setDrawColor(255, 255, 255); pdf.setLineWidth(3);
      pdf.rect(x + rectangle.x, y + rectangle.y, rectangle.width, rectangle.height);
      pdf.setDrawColor(20, 20, 20); pdf.setLineWidth(1);
      pdf.rect(x + rectangle.x, y + rectangle.y, rectangle.width, rectangle.height);
      pdf.setLineDashPattern([], 0);
      const radius = 11;
      const cx = Math.min(x + width - radius, Math.max(x + radius, x + rectangle.x + radius));
      const cy = Math.min(y + height - radius, Math.max(y + radius, y + rectangle.y - radius));
      pdf.setFillColor(255, 255, 255); pdf.circle(cx, cy, radius, "FD");
      pdf.setTextColor(0); pdf.setFontSize(11);
      pdf.text(String(numbers[revision.id]).padStart(2, "0"), cx, cy + 4, { align: "center" });
    }
  }
}
