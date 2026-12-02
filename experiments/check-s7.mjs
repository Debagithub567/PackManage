import assert from "node:assert/strict";
import { chromium } from "playwright";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { createArtworkFixture } from "./fixture.mjs";

// Browser-only smoke test. --live makes one real Gemini request through /api/analyze.
// The default replays a previously recorded real S3 response; production has no replay path.
const live = process.argv.includes("--live");
const output = path.resolve("artifacts/s7");
await mkdir(output, { recursive: true });
const fixture = await createArtworkFixture(output);
const cache = path.join(homedir(), "Library/Caches/ms-playwright");
const folders = (await readdir(cache)).filter(n => /^chromium_headless_shell-\d+$/.test(n)).sort((a, b) => Number(b.split("-").at(-1)) - Number(a.split("-").at(-1)));
const browser = await chromium.launch({ executablePath: process.env.S1_CHROMIUM_PATH || path.join(cache, folders[0], "chrome-headless-shell-mac-arm64/chrome-headless-shell"), headless: true });
const checks = [];
let page;
const record = message => { checks.push(message); console.log(message); };
let actual;
let requests = 0;
async function pdfText(file) {
  const task = getDocument({ data: new Uint8Array(await readFile(file)) });
  const pdf = await task.promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) pages.push((await (await pdf.getPage(i)).getTextContent()).items.map(item => item.str).join(" "));
  await task.destroy();
  return pages.join("\n");
}
try {
  page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("request", req => { if (req.url().endsWith("/api/analyze")) requests++; });
  if (!live) {
    actual = JSON.parse(await readFile(process.env.S7_ANALYSIS_FILE || "artifacts/s3/dynamic-conflict.json", "utf8"));
    await page.route("**/api/analyze", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(actual) }));
  }
  await page.goto(process.env.S1_BASE_URL || "http://127.0.0.1:3000");
  assert.equal(await page.title(), "PackManage");
  await page.getByRole("heading", { name: /Every change/ }).waitFor();
  await page.screenshot({ path: path.join(output, "landing.png"), fullPage: true });
  await page.getByRole("button", { name: "Start a revision", exact: true }).click();
  await page.getByRole("heading", { name: "Create a revision", exact: true }).waitFor();
  assert(await page.getByRole("button", { name: "Analyze artwork", exact: true }).isDisabled());
  await page.getByLabel("Upload artwork", { exact: true }).setInputFiles({ name: "invalid.pdf", mimeType: "application/pdf", buffer: Buffer.from("invalid") });
  await page.getByRole("alert").waitFor();
  await page.waitForFunction(() => !document.querySelector("input[type=file]").disabled);
  await page.getByLabel("Upload artwork", { exact: true }).setInputFiles(fixture);
  await page.getByText("2 original pages", { exact: false }).waitFor();
  await page.getByLabel("Page 2", { exact: true }).check();
  assert(await page.getByRole("button", { name: "Analyze artwork", exact: true }).isDisabled());
  await page.getByRole("button", { name: "Load selected pages", exact: true }).click();
  await page.getByText("Selected pages 1, 2", { exact: false }).waitFor();
  const preview = await page.getByAltText("Uploaded artwork preview").getAttribute("src");
  const email = live ? "Hi team, increase net weight from 480 g to 600 g on both panels.\nChange peach flavour to orange and replace honey with date syrup, including related illustrations and ingredients.\nUpdate the marketing tagline; the approved replacement copy and nutrition values are not ready. Ask us for the approved copy and values.\nKeep the ORCHARD brand logo unchanged.\nRemove the existing barcode and leave its area blank for now. Product team will supply the new GS1 barcode next week." : "Please increase net weight from 500 g to 700 g.\nKeep ORCHARD branding, peach flavour and the peach illustration unchanged.\nRemove the existing barcode and leave its area blank for now. Product team will supply the new GS1 barcode next week.";
  await page.getByRole("textbox").fill(email);
  await page.screenshot({ path: path.join(output, "create.png"), fullPage: true });
  const responsePromise = page.waitForResponse(r => r.url().endsWith("/api/analyze"), { timeout: 100000 });
  await page.getByRole("button", { name: "Analyze artwork", exact: true }).click();
  if (live) {
    await page.getByRole("status").filter({ hasText: "Analyzing artwork" }).waitFor();
    assert(await page.getByRole("button", { name: "Analyze artwork", exact: true }).isDisabled());
  }
  const response = await responsePromise;
  actual = await response.json();
  await writeFile(path.join(output, live ? "live-analysis.json" : "replayed-analysis.json"), JSON.stringify(actual, null, 2));
  assert(actual.success, `Analysis failed: ${actual.error?.message}`);
  assert(actual.analysis.revisions.length >= 2);
  await page.getByRole("region", { name: "Revision inspector", exact: true }).waitFor();
  for (const r of actual.analysis.revisions) assert(await page.locator(`#review-${r.id} .revision-head`).textContent().then(text => text.includes(r.element)));
  record(`${live ? "Live Gemini" : "Recorded real Gemini"} response renders all ${actual.analysis.revisions.length} revisions; PDF upload, page selection, errors and analysis loading passed`);
  await page.getByRole("button", { name: "Back to inputs", exact: true }).click();
  await page.getByRole("button", { name: "Return to review", exact: true }).click();
  assert.equal(await page.locator(".revision-head").count(), actual.analysis.revisions.length);
  const card = id => page.locator(`#review-${id}`);
  const select = id => card(id).locator(".revision-head").click();
  const annotation = id => page.locator(`[data-revision-id="${id}"]`);
  const boxed = actual.analysis.revisions.find(r => r.location.boundingBox && r.location.pageNumber === 1);
  assert(boxed, "Smoke input should produce a front-panel box");
  await annotation(boxed.id).locator("circle").click();
  assert.equal(await card(boxed.id).locator(".revision-head").getAttribute("aria-expanded"), "true");
  await select(boxed.id);
  assert.equal(await annotation(boxed.id).getAttribute("aria-pressed"), "true");
  const imageBounds = await page.locator(".stage-content img").boundingBox();
  const boxBounds = await annotation(boxed.id).locator("[data-annotation-box]").boundingBox();
  const [top, left, bottom, right] = boxed.location.boundingBox;
  assert(Math.abs(boxBounds.x + 1.5 - imageBounds.x - left / 1000 * imageBounds.width) < 2);
  assert(Math.abs(boxBounds.y + 1.5 - imageBounds.y - top / 1000 * imageBounds.height) < 2);
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  assert.equal(await page.locator("output").textContent(), "125%");
  await page.getByRole("button", { name: "Fit", exact: true }).click();
  await card(boxed.id).getByText("Confirm or flag location", { exact: true }).click();
  await card(boxed.id).getByRole("button", { name: "Confirm box location", exact: true }).click();
  await card(boxed.id).getByRole("button", { name: "Flag incorrect location", exact: true }).click();
  assert.equal(await annotation(boxed.id).count(), 0, "Flagging clears the unreliable box");
  await card(boxed.id).getByLabel("Page-specific location description", { exact: true }).fill("Front panel lower left, at the original net weight declaration.");
  await card(boxed.id).getByRole("button", { name: "Verify textual location", exact: true }).click();
  const backPage = actual.analysis.revisions.find(r => r.location.pageNumber === 2);
  if (backPage) { await select(backPage.id); assert.equal(await page.getByLabel("Artwork page", { exact: true }).inputValue(), "2"); }
  await page.screenshot({ path: path.join(output, live ? "review-live.png" : "review-replay.png"), fullPage: true });
  record("Bidirectional annotation/card selection, cross-page selection, overlay alignment, zoom and location confirmation/flagging passed");
  assert(await page.getByRole("button", { name: "Generate designer brief", exact: true }).isDisabled());
  await page.getByRole("button", { name: "Preview draft", exact: true }).click();
  await page.getByRole("heading", { name: "Written designer brief — WHAT to change", exact: true }).waitFor();
  assert(await page.getByRole("button", { name: "Download complete revision package PDF", exact: true }).isDisabled());
  async function download(button, name) {
    const waiting = page.waitForEvent("download");
    await page.getByRole("button", { name: button, exact: true }).click();
    const result = await waiting;
    const file = path.join(output, name);
    await result.saveAs(file);
    return file;
  }
  const draft = await download("Download draft PDF", live ? "live-draft.pdf" : "replay-draft.pdf");
  assert.match(await pdfText(draft), /DRAFT/);
  const original = await download("Download original artwork", "original.pdf");
  const hash = bytes => createHash("sha256").update(bytes).digest("hex");
  assert.equal(hash(await readFile(original)), hash(await readFile(fixture)));
  await page.getByRole("button", { name: "Return to review", exact: true }).click();
  record("Draft handoff, real draft PDF parsing, blocked approved export and byte-identical original download passed");
  for (const q of actual.analysis.clarifications) {
    if (q.revisionIds.length) await select(q.revisionIds[0]);
    const panel = card(q.id);
    await panel.getByLabel("Answer", { exact: true }).fill("yup i know");
    await panel.getByRole("button", { name: "Submit answer", exact: true }).click();
    await panel.getByRole("alert").filter({ hasText: "specific replacement" }).waitFor();
    assert(await panel.getByRole("button", { name: "Confirm answer & resolve", exact: true }).count() === 0);
    await panel.getByLabel("Answer", { exact: true }).fill("Approved final copy and value: 600 g; nutrition remains pending a separate approved update.");
    await panel.getByRole("button", { name: "Submit answer", exact: true }).click();
    await panel.getByRole("button", { name: "Answer later", exact: true }).click();
    assert.match(await panel.textContent(), /Answer later selected/);
    await panel.getByLabel("Answer", { exact: true }).fill("Approved final copy and value: 600 g.");
    await panel.getByRole("button", { name: "Submit answer", exact: true }).click();
    await panel.getByRole("button", { name: "Confirm answer & resolve", exact: true }).click();
    assert.match(await panel.textContent(), /Resolved/);
  }
  for (const c of actual.analysis.conflicts) {
    if (c.revisionIds.length) await select(c.revisionIds[0]);
    await card(c.id).getByLabel("Resolution explanation", { exact: true }).fill("Product team confirms observed artwork as the baseline and authorizes the requested replacement.");
    await card(c.id).getByRole("button", { name: "Resolve conflict", exact: true }).click();
    assert.match(await card(c.id).textContent(), /Resolved/);
  }
  if (actual.analysis.protectedElements.length > 1) await card(actual.analysis.protectedElements.at(-1).id).getByRole("button", { name: "Exclude", exact: true }).click();
  if (actual.analysis.protectedElements.length) {
    const protection = card(actual.analysis.protectedElements[0].id);
    await protection.getByText("Edit preservation instruction", { exact: true }).click();
    await protection.getByLabel("Preservation instruction", { exact: true }).fill("Manager confirms branding and clear space must stay unchanged.");
    await page.getByRole("button", { name: "Confirm all remaining protected elements", exact: true }).click();
    assert.match(await protection.textContent(), /confirmed/);
  }
  const rejectedId = actual.analysis.revisions.at(-1).id;
  for (const r of actual.analysis.revisions) {
    await select(r.id);
    if (r.id === rejectedId) {
      await card(r.id).getByRole("button", { name: "Remove", exact: true }).click();
      assert.equal(await annotation(r.id).count(), 0);
      continue;
    }
    const details = card(r.id).locator(".location-review");
    if (!await details.getAttribute("open").then(x => x !== null)) await details.locator("summary").click();
    if (!await card(r.id).getByRole("button", { name: "Confirm box location", exact: true }).isEnabled()) {
      await card(r.id).getByLabel("Page-specific location description", { exact: true }).fill("Front panel: product declaration area, as reviewed against the original artwork.");
      await card(r.id).getByRole("button", { name: "Verify textual location", exact: true }).click();
    }
    // Exercise normal acceptance when its business prerequisites are complete.
    if (await card(r.id).getByRole("button", { name: "Approve", exact: true }).isEnabled()) {
      await card(r.id).getByRole("button", { name: "Approve", exact: true }).click();
      await card(r.id).getByRole("button", { name: "Reopen", exact: true }).click();
    }
    await card(r.id).getByLabel("Brand manager comment", { exact: true }).fill("Manager: preserve clear space around this change.");
    await card(r.id).getByRole("button", { name: "Add comment", exact: true }).click();
    assert.match(await card(r.id).textContent(), /Saved manager comment/);
    assert.equal(await card(r.id).locator(".revision-head .badge").textContent(), "Pending", "Adding a comment must not approve the issue");
    if (r.id === actual.analysis.revisions[0].id) await card(r.id).getByLabel("Brand manager comment", { exact: true }).fill("Manager: preserve clear space around this change. Confirmed.");
    if (await card(r.id).getByRole("button", { name: "Approve", exact: true }).isEnabled()) {
      await card(r.id).getByRole("button", { name: "Approve", exact: true }).click();
      await card(r.id).getByRole("button", { name: "Reopen", exact: true }).click();
    }
    await card(r.id).getByText("Edit instruction and secondary details", { exact: true }).click();
    await card(r.id).getByRole("button", { name: "Edit instruction", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Review note", { exact: true }).fill("Manager: preserve clear space around this change.");
    if (["replace", "add"].includes(r.operation) && !r.newValue) await dialog.getByLabel("Proposed value", { exact: true }).fill("Product-team approved replacement");
    await dialog.getByRole("button", { name: "Save and approve", exact: true }).click();
    assert.equal(await card(r.id).locator(".revision-head .badge").textContent(), "Approved");
  }
  assert(await page.getByRole("button", { name: "Generate designer brief", exact: true }).isEnabled());
  record(`Review passed: ${actual.analysis.clarifications.length} clarifications, ${actual.analysis.conflicts.length} conflicts, ${actual.analysis.protectedElements.length} protections; edit/accept/reopen/reject and summary/finalization rules`);
  await page.getByRole("button", { name: "Hide marks", exact: true }).click();
  await page.getByRole("button", { name: "Generate designer brief", exact: true }).click();
  assert(await page.getByLabel("Artwork annotations", { exact: true }).isVisible(), "Generation restores the annotated handoff view");
  const approved = await download("Download complete revision package PDF", live ? "live-approved.pdf" : "replay-approved.pdf");
  const approvedText = await pdfText(approved);
  assert.match(approvedText, /APPROVED/);
  assert(approvedText.includes(actual.analysis.revisions[0].id));
  assert(approvedText.includes("Manager: preserve clear space around this change."));
  if (actual.analysis.protectedElements.length) assert(approvedText.includes("Manager confirms branding and clear space must stay unchanged."));
  const artworkPdf = await download("Download annotated artwork PDF", "approved-artwork.pdf");
  const artworkText = await pdfText(artworkPdf);
  assert.match(artworkText, /Original artwork/);
  assert(!artworkText.includes("Structured Revision Brief"));
  const briefPdf = await download("Download written designer brief PDF", "approved-brief.pdf");
  const briefText = await pdfText(briefPdf);
  assert.match(briefText, /Structured Revision Brief/);
  assert(briefText.includes("Manager: preserve clear space around this change."));
  assert(!briefText.includes("Original artwork — page"));
  record("All three real PDF downloads passed; approved instructions, manager comments and modified protections reach the written outputs");
  await page.screenshot({ path: path.join(output, "handoff.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await page.screenshot({ path: path.join(output, "handoff-mobile.png"), fullPage: true });
  await page.getByRole("button", { name: "Return to review", exact: true }).click();
  await select(actual.analysis.revisions[0].id);
  await card(actual.analysis.revisions[0].id).getByRole("button", { name: "Reopen", exact: true }).click();
  await page.getByRole("button", { name: "Preview draft", exact: true }).click();
  assert(await page.getByRole("button", { name: "Download complete revision package PDF", exact: true }).isDisabled());
  record("Approved PDF parsed, mobile handoff fits viewport, material review changes invalidate finalization");
  // Explicit provider error only in this test; successful real results must remain intact.
  await page.getByRole("button", { name: "Return to review", exact: true }).click();
  await page.getByText("Reanalyze with recorded answers", { exact: true }).click();
  await page.route("**/api/analyze", route => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ success: false, error: { code: "AI_UNAVAILABLE", message: "Smoke test provider unavailable; retry later.", retryable: true } }) }));
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Reanalyze artwork", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "Smoke test provider unavailable" }).waitFor();
  assert.equal(await page.locator(".revision-head").count(), actual.analysis.revisions.length);
  assert.equal(requests, 2, "Exactly one analysis and one explicit failure; no implicit AI calls");
  assert.deepEqual(errors, []);
  record("Analysis failure preserves review, errors render, no browser exceptions or implicit AI calls");
  await page.getByRole("button", { name: "Reset workspace", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Reset workspace", exact: true }).click();
  for (const type of ["jpeg", "png"]) {
    const base64 = type === "jpeg" ? preview.split(",")[1] : await page.evaluate(async url => {
      const image = new Image(); image.src = url; await image.decode();
      const canvas = document.createElement("canvas"); canvas.width = image.width; canvas.height = image.height;
      canvas.getContext("2d").drawImage(image, 0, 0);
      return canvas.toDataURL("image/png").split(",")[1];
    }, preview);
    await page.getByLabel("Upload artwork", { exact: true }).setInputFiles({ name: `artwork.${type}`, mimeType: `image/${type}`, buffer: Buffer.from(base64, "base64") });
    await page.getByText("1 original pages", { exact: false }).waitFor();
    await page.waitForFunction(() => !document.querySelector("input[type=file]").disabled);
    assert(await page.getByAltText("Uploaded artwork preview").isVisible());
  }
  record("Return from unchanged inputs preserves review; unapplied page selection blocks analysis; reset and PNG/JPEG upload passed");
  await writeFile(path.join(output, live ? "live-results.json" : process.env.S7_ANALYSIS_FILE ? "recorded-live-results.json" : "replay-results.json"), JSON.stringify({ checks, model: actual.model, elapsedMs: actual.elapsedMs, live, requests }, null, 2));
} catch (error) {
  console.error((await page?.locator("body").innerText())?.slice(0, 3500));
  await page?.screenshot({ path: path.join(output, "failure.png"), fullPage: true });
  throw error;
} finally { await browser.close(); }
