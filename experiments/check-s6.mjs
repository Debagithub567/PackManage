import assert from "node:assert/strict";
import { chromium } from "playwright";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { createCanvas } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { createArtworkFixture } from "./fixture.mjs";

const output = path.resolve("artifacts/s6");
await mkdir(output, { recursive: true });
const actual = JSON.parse(await readFile("artifacts/s3/complete.json", "utf8"));
const cache = path.join(homedir(), "Library/Caches/ms-playwright");
const folders = (await readdir(cache)).filter(n => /^chromium_headless_shell-\d+$/.test(n)).sort((a,b) => Number(b.split("-").at(-1))-Number(a.split("-").at(-1)));
const browser = await chromium.launch({ executablePath: process.env.S1_CHROMIUM_PATH || path.join(cache, folders[0], "chrome-headless-shell-mac-arm64/chrome-headless-shell"), headless: true });
const checks = [];
async function inspect(file, prefix) {
  const task = getDocument({ data: new Uint8Array(await readFile(file)) });
  const pdf = await task.promise;
  const pages = [];
  const dimensions = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    pages.push(content.items.map(item => item.str).join(" "));
    dimensions.push({ width: viewport.width, height: viewport.height });
    for (const item of content.items.filter(i => i.str?.trim())) {
      assert(item.transform[4] >= 30 && item.transform[4] + item.width <= viewport.width - 29, `Horizontal text clipping on ${prefix} page ${i}: ${item.str}`);
      assert(item.transform[5] >= 14 && item.transform[5] <= viewport.height - 25, `Vertical text clipping on ${prefix} page ${i}: ${item.str}`);
    }
    // Actual PDF pages rendered independently of the app for visual inspection.
    if (i <= 4 || /DO NOT CHANGE|Future Dependencies|LONG_SOURCE_END/.test(pages.at(-1))) {
      const canvas = createCanvas(Math.ceil(viewport.width * 1.5), Math.ceil(viewport.height * 1.5));
      await page.render({ canvas, canvasContext: canvas.getContext("2d"), viewport: page.getViewport({ scale: 1.5 }) }).promise;
      await writeFile(path.join(output, `${prefix}-page-${i}.png`), canvas.toBuffer("image/png"));
    }
  }
  await task.destroy();
  return { pages, dimensions, text: pages.join("\n") };
}
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1100 }, acceptDownloads: true });
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  let replay = actual;
  let requests = 0;
  await page.route("**/api/analyze", route => { requests++; return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(replay) }); });
  await page.goto(process.env.S1_BASE_URL || "http://127.0.0.1:3000");
  await page.getByLabel("Artwork", { exact: true }).setInputFiles("artifacts/s3/synthetic-artwork.pdf");
  await page.getByTestId("artwork-info").waitFor();
  await page.getByRole("button", { name: "Load all pages for analysis", exact: true }).click();
  await page.waitForFunction(() => !document.querySelector('input[type=file]').disabled);
  await page.getByLabel("Change request", { exact: true }).fill("Hi team, please increase net weight from 480 g to 600 g.\nChange peach flavour to orange and replace honey with date syrup.\nUpdate the marketing tagline; the approved replacement copy and nutrition values are not ready.\nKeep the ORCHARD brand logo unchanged.");
  await page.getByRole("button", { name: "Analyze with Gemini", exact: true }).click();
  await page.getByTestId("proposal").waitFor();
  assert.equal(await page.getByRole("button", { name: "Download approved PDF", exact: true }).isDisabled(), true);
  const preview = await page.locator('[data-testid="artwork-stage"] img').getAttribute("src");
  await writeFile(path.join(output, "source-artwork.jpg"), Buffer.from(preview.split(",")[1], "base64"));
  // Hold font loading to observe loading state and duplicate prevention.
  let releaseFont; const held = new Promise(resolve => { releaseFont = resolve; });
  let fontRequests = 0;
  await page.route("**/fonts/NotoSans-Regular.ttf", async route => { fontRequests++; await held; await route.fulfill({ status: 200, contentType: "font/ttf", body: await readFile("public/fonts/NotoSans-Regular.ttf") }); });
  const draftDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download draft PDF", exact: true }).click();
  await page.getByText("Generating designer package PDF…", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Download draft PDF", exact: true }).isDisabled(), true);
  releaseFont();
  const draft = await draftDownload;
  const draftPath = path.join(output, "PackManage-Draft.pdf"); await draft.saveAs(draftPath);
  const draftInfo = await inspect(draftPath, "draft");
  assert(draftInfo.pages[0].includes("DRAFT") && draftInfo.text.includes("NOT APPROVED"));
  assert(draftInfo.pages[1].includes("page 1 of 2") && draftInfo.pages[2].includes("page 2 of 2"));
  assert(draftInfo.text.includes("Missing replacement") && draftInfo.text.includes("Unverified location") && draftInfo.text.includes("Pending preservation"));
  assert(draftInfo.text.includes(actual.analysis.revisions[0].sources[0].quote));
  assert.equal(fontRequests, 1);
  checks.push("Actual S3 draft PDF: both original pages, text/graphic annotations, pending questions/locations/values/protection, exact source quotes, loading state and blocked approved download passed");

  // Test export failure via unsupported text, then successful recovery. All edits
  // below are explicit fixtures; no extra AI requests or invented production data.
  const dynamic = JSON.parse(await readFile("artifacts/s3/dynamic-conflict.json", "utf8"));
  const stress = structuredClone(dynamic);
  const longQuote = `LONG_SOURCE_START ${"Approved source reference; preserve exact wording and layout evidence. ".repeat(100)}LONG_SOURCE_END`;
  stress.analysis.productName = "Crème — Ω Продукт / Pack?";
  stress.analysis.revisions[0].sources.push({ type: "email", referenceId: "L4", quote: longQuote });
  stress.analysis.revisions = stress.analysis.revisions.map(r => ({ ...r, location: { ...r.location, pageNumber: r.location.pageNumber === 2 ? 3 : r.location.pageNumber } }));
  const targetId = stress.analysis.revisions[0].id;
  stress.analysis.clarifications.push({ id: "Q-S6", question: "Approved front weight?", reason: "Explicit test question for answer-source export", revisionIds: [targetId], targets: [{ revisionId: targetId, field: "newValue" }], blocking: true, answer: "", status: "unanswered", resolution: "open" });
  stress.analysis.revisions[0].clarificationIds.push("Q-S6");
  const fixture = await createArtworkFixture(output, true);
  await page.getByLabel("Artwork", { exact: true }).setInputFiles(fixture);
  await page.getByTestId("artwork-info").filter({ hasText: "Page 1 of 3" }).waitFor();
  await page.getByLabel("Pages to analyze", { exact: true }).fill("1,3");
  await page.getByRole("button", { name: "Load selected pages", exact: true }).click();
  await page.waitForFunction(() => !document.querySelector('input[type=file]').disabled);
  await page.getByLabel("Change request", { exact: true }).fill(`Please increase net weight to 700 g. The existing net weight is 500 g.\nKeep ORCHARD branding, peach flavour, the peach illustration, recipe and marketing claims unchanged.\nRemove the existing barcode and leave its area blank for now. Product team will supply the new GS1 barcode next week.\n${longQuote}`);
  replay = structuredClone(stress); replay.analysis.productName += " 🥭";
  await page.getByRole("button", { name: "Analyze with Gemini", exact: true }).click();
  await page.getByTestId("proposal").waitFor();
  const state = () => page.getByTestId("proposal").textContent().then(JSON.parse);
  const beforeFailure = await state();
  await page.getByRole("button", { name: "Download draft PDF", exact: true }).click();
  await page.locator("main [role=alert]").filter({ hasText: "unsupported character" }).waitFor();
  assert.deepEqual(await state(), beforeFailure);
  replay = stress;
  await page.getByRole("button", { name: "Analyze with Gemini", exact: true }).click();
  await page.waitForFunction(() => !document.querySelector('input[type=file]').disabled);
  const conflictDraftDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download draft PDF", exact: true }).click();
  const conflictDraft = await conflictDraftDownload;
  const conflictDraftPath = path.join(output, "PackManage-Conflict-Draft.pdf"); await conflictDraft.saveAs(conflictDraftPath);
  const conflictDraftInfo = await inspect(conflictDraftPath, "conflict-draft");
  assert(conflictDraftInfo.text.includes("BLOCKING conflict") && conflictDraftInfo.text.includes("Q-S6"));
  const question = page.locator('[data-question-id="Q-S6"]');
  await question.getByLabel("Answer for Q-S6", { exact: true }).fill("700 g");
  await question.getByRole("button", { name: "Record answer", exact: true }).click();
  await question.getByRole("button", { name: "Apply to explicit targets", exact: true }).click();
  await question.getByRole("button", { name: "Resolve after review", exact: true }).click();
  const conflict = stress.analysis.conflicts[0];
  const conflictPanel = page.locator(`[data-conflict-id="${conflict.id}"]`);
  await conflictPanel.getByLabel(`Resolution for ${conflict.id}`, { exact: true }).fill("Brand manager confirms observed 480 g as baseline and authorizes replacement.");
  await conflictPanel.getByRole("button", { name: "Resolve conflict", exact: true }).click();
  const select = id => page.locator(`[data-revision-card="${id}"]`).click();
  await select(targetId);
  await page.getByLabel("Location page", { exact: true }).selectOption("1");
  await page.getByLabel("Page-specific location description", { exact: true }).fill("Front panel bottom-left weight declaration.");
  await page.getByRole("button", { name: "Verify textual location", exact: true }).click();
  await page.getByRole("button", { name: "Accept selected proposal", exact: true }).click();
  const rejectedId = stress.analysis.revisions[1].id;
  await select(rejectedId);
  await page.getByLabel("Rejection note", { exact: true }).fill("Authorized exception: back-panel change withdrawn for this test.");
  await page.getByRole("button", { name: "Reject selected proposal", exact: true }).click();
  const barcodeId = stress.analysis.revisions[2].id;
  await select(barcodeId);
  await page.getByRole("button", { name: "Confirm box location", exact: true }).click();
  await page.getByRole("button", { name: "Accept selected proposal", exact: true }).click();
  await page.locator(`[data-protection-id="${stress.analysis.protectedElements[0].id}"]`).getByRole("button", { name: "Confirm preservation", exact: true }).click();
  await page.locator(`[data-protection-id="${stress.analysis.protectedElements[1].id}"]`).getByRole("button", { name: "Exclude preservation", exact: true }).click();
  assert.equal(await page.getByTestId("finalization-blockers").count(), 0);
  assert.equal(await page.getByRole("button", { name: "Download approved PDF", exact: true }).isDisabled(), true, "Even blocker-free review requires explicit finalization");
  await page.getByRole("button", { name: "Finalize approved package", exact: true }).click();
  assert.match(await page.getByTestId("finalization-status").textContent(), /^Finalized/);
  const approvedDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download approved PDF", exact: true }).click();
  const approved = await approvedDownload;
  assert.match(approved.suggestedFilename(), /^PackManage-[a-zA-Z0-9-]+-Approved\.pdf$/);
  const approvedPath = path.join(output, "PackManage-Approved.pdf"); await approved.saveAs(approvedPath);
  const approvedInfo = await inspect(approvedPath, "approved");
  assert(approvedInfo.pages[0].includes("APPROVED") && approvedInfo.pages[0].includes(stress.analysis.productName));
  assert(approvedInfo.pages[0].includes("1, 3") && approvedInfo.pages[0].includes("Excluded original pages"));
  assert(approvedInfo.pages[1].includes("page 1 of 3") && approvedInfo.pages[2].includes("page 3 of 3"));
  assert(approvedInfo.dimensions[1].height > approvedInfo.dimensions[1].width);
  assert(approvedInfo.dimensions[2].width > approvedInfo.dimensions[2].height);
  assert(!approvedInfo.pages[1].includes("01"), "Verified textual location must not invent a marker");
  assert(approvedInfo.pages[2].includes("03") && !approvedInfo.pages[2].includes("02"));
  assert(approvedInfo.text.includes("03") && approvedInfo.text.includes(barcodeId));
  assert(approvedInfo.text.includes("no visual box") && approvedInfo.text.includes("Front panel bottom-left"));
  assert(approvedInfo.text.includes("answer Q-S6") && approvedInfo.text.includes("700 g"));
  assert(approvedInfo.text.includes("LONG_SOURCE_START") && approvedInfo.text.includes("LONG_SOURCE_END"));
  assert(approvedInfo.pages.filter(p => p.includes("Revision ID") && p.includes("Source")).length > 1, "Long source must paginate with repeated table headers");
  const protectedPage = approvedInfo.pages.find(p => p.includes("DO NOT CHANGE"));
  assert(protectedPage.includes("ORCHARD branding") && !protectedPage.includes("Peach illustration"));
  assert(approvedInfo.text.includes("Remove the existing barcode and leave its area blank for now."));
  assert(approvedInfo.text.includes("Product team will supply the new GS1 barcode next week"));
  const brief = approvedInfo.pages.slice(3, approvedInfo.pages.findIndex(p => p.includes("DO NOT CHANGE"))).join(" ");
  assert(!brief.includes(rejectedId), "Rejected proposal excluded from actionable brief");
  const originalDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download original artwork", exact: true }).click();
  const original = await originalDownload; const originalPath = path.join(output, "original-download.pdf"); await original.saveAs(originalPath);
  const hash = data => createHash("sha256").update(data).digest("hex");
  assert.equal(hash(await readFile(fixture)), hash(await readFile(originalPath)));
  await select(targetId);
  await page.getByLabel("Revision instruction", { exact: true }).fill("Revised reviewed instruction for follow-up test.");
  await page.getByRole("button", { name: "Save without approving", exact: true }).click();
  assert.equal(await page.getByRole("button", { name: "Download approved PDF", exact: true }).isDisabled(), true);
  assert.match(await page.getByTestId("finalization-status").textContent(), /^Draft/);
  // Existing image preprocessing feeds the same production PDF path.
  for (const extension of ["jpg", "png"]) {
    const jpeg = await readFile(path.join(output, "source-artwork.jpg"));
    let buffer = jpeg;
    if (extension === "png") {
      buffer = Buffer.from(await page.evaluate(async base64 => {
        const image = new Image(); image.src = `data:image/jpeg;base64,${base64}`; await image.decode();
        const canvas = document.createElement("canvas"); canvas.width = image.width; canvas.height = image.height;
        canvas.getContext("2d").drawImage(image, 0, 0); return canvas.toDataURL("image/png").split(",")[1];
      }, jpeg.toString("base64")), "base64");
    }
    replay = actual;
    await page.getByLabel("Artwork", { exact: true }).setInputFiles({ name: `artwork.${extension}`, mimeType: extension === "png" ? "image/png" : "image/jpeg", buffer });
    await page.getByTestId("artwork-info").filter({ hasText: "Page 1 of 1" }).waitFor();
    await page.getByRole("button", { name: "Analyze with Gemini", exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('input[type=file]').disabled);
    const waiting = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download draft PDF", exact: true }).click();
    const download = await waiting;
    const imagePath = path.join(output, `image-${extension}-draft.pdf`); await download.saveAs(imagePath);
    const imageInfo = await inspect(imagePath, `image-${extension}`);
    assert(imageInfo.pages[1].includes("page 1 of 1"));
  }
  assert.equal(requests, 5, "Rendering/export/review must not trigger any additional analysis calls");
  assert.deepEqual(errors, []);
  checks.push("Approved PDF: explicit finalization, original pages 1/3 (portrait/landscape), excluded page disclosure, marker 03 and textual-only revision 01, rejected gap 02, long-source pagination, exact answer source, Unicode, protected elements and barcode dependency passed");
  checks.push("JPEG and PNG uploads export through the same processed-artwork PDF path");
  checks.push("Unsupported-character export failure preserves review and allows retry; original download SHA-256 matches; material edits disable approved download; no extra AI calls");
  await writeFile(path.join(output, "results.json"), JSON.stringify({ checks, draftPath, draftPages: draftInfo.pages.length, approvedPath, approvedPages: approvedInfo.pages.length, originalSha256: hash(await readFile(fixture)) }, null, 2));
  console.log(checks.join("\n"));
} finally { await browser.close(); }
