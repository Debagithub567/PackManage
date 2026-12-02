import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { createCanvas } from "@napi-rs/canvas";
import { createDesignerPdf } from "../lib/export/designer-pdf.ts";
import { packageFilename } from "../lib/export/package-data.ts";

// Explicit test decisions over the existing processed artwork, not production fixtures.
const output = "artifacts/deliverables";
await mkdir(output, { recursive: true });
const font = (await readFile("public/fonts/NotoSans-Regular.ttf")).toString("base64");
const jpg = (await readFile("artifacts/s6/source-artwork.jpg")).toString("base64");
const page = { width: 1200, height: 1600, previewUrl: `data:image/jpeg;base64,${jpg}`, mimeType: "image/jpeg", base64: jpg, extractedText: "" };
const artwork = { fileName: "original.pdf", originalFile: new File(["original source bytes"], "original.pdf"), totalPages: 3,
  pages: [{ ...page, pageNumber: 1 }, { ...page, pageNumber: 3 }] };
const base = { elementType: "text", kind: "direct", operation: "replace", currentValue: "380 g", newValue: "500 g",
  instruction: "Set the net weight to 500 g, preserving surrounding clear space.", reason: "Product team increased pack size.", evidence: "380 g",
  sources: [{ type: "email", referenceId: "L1", quote: "Increase the pack to 500 g." }, { type: "answer", referenceId: "Q1", quote: "500 g is approved." }],
  clarificationIds: [], status: "accepted", reviewNote: "Manager: preserve the clear space around the weight." };
const analysis = { productName: "Delivery verification", revisions: [
  { ...base, id: "ISSUE-A", element: "Front net weight", location: { pageNumber: 1, boundingBox: [600, 100, 700, 400], description: "Front lower-left weight declaration.", status: "user_verified" } },
  { ...base, id: "REMOVED-ISSUE", element: "Rejected change must not appear", status: "rejected", reviewNote: "Removed by manager.", location: { pageNumber: 1, boundingBox: [100, 100, 200, 400], description: "Front upper text.", status: "unverified" } },
  { ...base, id: "ISSUE-C", element: "Back net weight", status: "edited", location: { pageNumber: 3, boundingBox: [700, 100, 800, 400], description: "Back lower-left weight declaration.", status: "user_verified" } },
  { ...base, id: "ISSUE-D", element: "Textual-only issue", location: { pageNumber: 3, boundingBox: null, description: "Back panel footer immediately below the ingredients.", status: "user_verified" } },
], clarifications: [], conflicts: [], protectedElements: [
  { id: "P1", element: "Confirmed ORCHARD logo", reason: "Manager modified instruction: retain the wordmark and its clear space.", status: "confirmed", location: { pageNumber: 1, boundingBox: null, description: "Front top wordmark", status: "unverified" } },
  { id: "P2", element: "EXCLUDED PROTECTION", reason: "Not mandatory", status: "excluded", location: { pageNumber: 1, boundingBox: null, description: "Front", status: "unverified" } },
], dependencies: [{ id: "D1", description: "New barcode supplied next week", nextAction: "Product team supplies the new barcode.", revisionIds: ["ISSUE-C"], sources: base.sources }, { id: "D-removed", description: "Removed-only future action", nextAction: "REMOVED DEPENDENCY MUST NOT EXECUTE", revisionIds: ["REMOVED-ISSUE"], sources: base.sources }], warnings: [] };
async function inspect(content) {
  const blob = createDesignerPdf({ artwork, analysis, mode: "approved", content }, font);
  await writeFile(`${output}/${content}.pdf`, new Uint8Array(await blob.arrayBuffer()));
  const task = getDocument({ data: new Uint8Array(await blob.arrayBuffer()) });
  const pdf = await task.promise;
  const pages = [];
  const artworkPages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const p = await pdf.getPage(i);
    const items = (await p.getTextContent()).items;
    const text = items.map(item => item.str).join(" ");
    pages.push(text);
    if (/Structured Revision Brief/.test(text)) {
      const viewport = p.getViewport({ scale: 1.5 });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      await p.render({ canvas, canvasContext: canvas.getContext("2d"), viewport }).promise;
      await writeFile(`${output}/${content}-brief-${i}.png`, canvas.toBuffer("image/png"));
    }
    if (/Original artwork — page/.test(text)) {
      artworkPages.push({ text, labels: items.map(item => item.str).filter(text => /^\d\d$/.test(text)) });
      const viewport = p.getViewport({ scale: 1.2 });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      await p.render({ canvas, canvasContext: canvas.getContext("2d"), viewport }).promise;
      await writeFile(`${output}/${content}-artwork-${i}.png`, canvas.toBuffer("image/png"));
    }
  }
  await task.destroy();
  return { pages, artworkPages, text: pages.join("\n") };
}
for (const content of ["complete", "artwork", "brief"]) {
  const result = await inspect(content);
  if (content !== "brief") {
    assert.equal(result.artworkPages.length, 2, "Every selected original page is included");
    assert.match(result.artworkPages[0].text, /page 1 of 3/);
    assert.match(result.artworkPages[1].text, /page 3 of 3/);
    assert.deepEqual(result.artworkPages[0].labels, ["01"]);
    assert.deepEqual(result.artworkPages[1].labels, ["03"], "Stable numbering skips removed 02 and textual-only 04");
  } else assert.equal(result.artworkPages.length, 0);
  if (content !== "artwork") {
    assert.match(result.text, /Structured Revision Brief/);
    assert.match(result.text, /Brand manager/);
    assert(result.text.includes(base.reviewNote));
    assert(result.text.includes(base.instruction));
    assert(result.text.includes(base.sources[0].quote));
    assert(result.text.includes(base.sources[1].quote));
    assert(result.text.includes("DO NOT CHANGE"));
    assert(result.text.includes(analysis.protectedElements[0].reason));
    assert(result.text.includes(analysis.dependencies[0].nextAction));
    assert(result.text.includes("no visual box"));
    assert(!result.text.includes("REMOVED-ISSUE"));
    assert(!result.text.includes("REMOVED DEPENDENCY MUST NOT EXECUTE"));
    assert(!result.text.includes("Rejected change must not appear"));
    const protectedSection = result.pages.find(p => p.includes("DO NOT CHANGE"));
    assert(!protectedSection.includes("EXCLUDED PROTECTION"));
  } else assert(!result.text.includes("Structured Revision Brief"));
  const pending = structuredClone(analysis); pending.revisions[0].status = "pending";
  assert.throws(() => createDesignerPdf({ artwork, analysis: pending, mode: "approved", content }, font), /blockers/);
  const outside = structuredClone(analysis); outside.revisions[0].location.pageNumber = 2;
  assert.throws(() => createDesignerPdf({ artwork, analysis: outside, mode: "approved", content }, font), /outside the selected/);
}
assert.match(packageFilename(analysis.productName, "approved", "artwork"), /-Approved-Annotated-Artwork\.pdf$/);
assert.match(packageFilename(analysis.productName, "approved", "brief"), /-Approved-Designer-Brief\.pdf$/);
console.log("All three S6 PDF outputs passed: selected pages, stable markers 01/03, omitted removed 02 and unboxed 04, approved instructions, manager comments, exact email/answer sources, modified protections, dependencies and approval/page safeguards.");
