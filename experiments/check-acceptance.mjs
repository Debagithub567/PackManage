import assert from "node:assert/strict";
import { chromium } from "playwright";
import { jsPDF } from "jspdf";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

// One real request, synthetic artwork input only. No injected analysis response.
const output = path.resolve("artifacts/acceptance");
await mkdir(output, { recursive: true });
const pdf = new jsPDF({ unit: "pt", format: [600, 800] });
pdf.setFontSize(35); pdf.text("ORCHARD GRANOLA", 60, 100);
pdf.setFontSize(24); pdf.text("Natural Plant-Based", 60, 220);
pdf.setFontSize(18); pdf.text("Nutrition per 100 g: energy 400 kcal", 60, 420);
pdf.setFontSize(32); pdf.text("NET WT 380 g", 60, 650);
pdf.setFontSize(11); pdf.text("SYNTHETIC ACCEPTANCE TEST ARTWORK", 60, 750);
const file = path.join(output, "granola-380g.pdf");
await writeFile(file, Buffer.from(pdf.output("arraybuffer")));
const cache = path.join(homedir(), "Library/Caches/ms-playwright");
const folders = (await readdir(cache)).filter(n => /^chromium_headless_shell-\d+$/.test(n)).sort((a, b) => Number(b.split("-").at(-1)) - Number(a.split("-").at(-1)));
const browser = await chromium.launch({ executablePath: process.env.S1_CHROMIUM_PATH || path.join(cache, folders[0], "chrome-headless-shell-mac-arm64/chrome-headless-shell"), headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.goto(process.env.S1_BASE_URL || "http://127.0.0.1:3000");
  await page.getByRole("button", { name: "Start a revision", exact: true }).click();
  await page.getByLabel("Upload artwork", { exact: true }).setInputFiles(file);
  await page.getByAltText("Uploaded artwork preview").waitFor();
  await page.getByLabel("Change-request email", { exact: true }).fill("We're increasing the current 380 g granola pack to 500 g.\nRemove the claim \"6 plant-based foods\".\nUpdate the nutrition panel for the forthcoming recipe change, but the approved new nutrition values are not ready; ask us for them.\nKeep the ORCHARD brand unchanged.");
  const responsePromise = page.waitForResponse(r => r.url().endsWith("/api/analyze"), { timeout: 100000 });
  await page.getByRole("button", { name: "Analyze artwork", exact: true }).click();
  const response = await responsePromise;
  const result = await response.json();
  await writeFile(path.join(output, "live-analysis.json"), JSON.stringify(result, null, 2));
  assert(result.success, result.error?.message);
  const { analysis } = result;
  const weights = analysis.revisions.filter(r => /weight|net quantity|pack size/i.test(r.element));
  assert(weights.length > 0, "Explicit weight revision must be included");
  for (const weight of weights) {
    assert.equal(weight.newValue.replace(/\s/g, ""), "500g");
    assert(!analysis.clarifications.some(q => q.targets.some(t => t.revisionId === weight.id && t.field === "newValue")), "Do not ask again for supplied 500 g");
  }
  const claim = analysis.revisions.find(r => /plant|6.*food/i.test(r.element));
  assert(claim, "Keep the unmatched requested claim visible");
  assert.equal(claim.currentValue, null);
  assert.equal(claim.location.pageNumber, null);
  assert.equal(claim.location.boundingBox, null);
  assert.match(claim.location.description, /Not located/);
  assert(analysis.clarifications.some(q => q.blocking && q.revisionIds.includes(claim.id)));
  const nutrition = analysis.revisions.filter(r => /nutrit/i.test(r.element));
  assert(nutrition.length > 0);
  assert(nutrition.every(r => r.newValue === null));
  await page.getByRole("region", { name: "Revision inspector", exact: true }).waitFor();
  assert(await page.getByRole("button", { name: "Approve & generate brief", exact: true }).isDisabled());
  await page.locator(`#review-${claim.id} .revision-head`).click();
  await page.getByText(claim.location.description, { exact: false }).first().waitFor();
  await page.screenshot({ path: path.join(output, "missing-claim.png"), fullPage: true });
  assert.deepEqual(errors, []);
  const summary = { model: result.model, elapsedMs: result.elapsedMs, revisions: analysis.revisions.length, questions: analysis.clarifications.length,
    checks: ["Explicit 380 g to 500 g preserved without replacement question", "6 plant-based foods not substituted with Natural Plant-Based; no current value or box, blocking location question", "Nutrition values remain unknown", "Missing-element state renders and approval stays blocked", "No browser exceptions"] };
  await writeFile(path.join(output, "results.json"), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));
} finally { await browser.close(); }
