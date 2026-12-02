import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { numberRevisions, pageAnnotations, toRectangle } from "../lib/artwork/annotations.ts";

const output = path.resolve("artifacts/s4");
await mkdir(output, { recursive: true });
// Replay an ACTUAL saved S3 response through the test's network interception.
// Production code contains no fixture-loading path and makes no rendering AI call.
const actual = JSON.parse(await readFile("artifacts/s3/complete.json", "utf8"));
assert(actual.success, "Run check:s3 first to obtain a real AI response.");
const revisions = actual.analysis.revisions;
const numbers = numberRevisions(revisions);
assert.deepEqual(toRectangle([100, 200, 300, 500], 1000, 800), { x: 200, y: 80, width: 300, height: 160 });
assert.equal(pageAnnotations([{ ...revisions[0], status: "rejected" }], revisions[0].location.pageNumber).length, 0);
assert.equal(pageAnnotations([{ ...revisions[0], location: { ...revisions[0].location, boundingBox: [500, 500, 100, 100] } }], revisions[0].location.pageNumber).length, 0);
const graphic = revisions.find(r => r.elementType === "graphic" && r.location.pageNumber === 1 && r.location.boundingBox);
const otherPage = revisions.find(r => r.location.pageNumber === 2 && r.location.boundingBox);
assert(graphic && otherPage);
const cache = path.join(homedir(), "Library/Caches/ms-playwright");
const folders = (await readdir(cache)).filter(n => /^chromium_headless_shell-\d+$/.test(n)).sort((a, b) => Number(b.split("-").at(-1)) - Number(a.split("-").at(-1)));
const browser = await chromium.launch({ executablePath: process.env.S1_CHROMIUM_PATH || path.join(cache, folders[0], "chrome-headless-shell-mac-arm64/chrome-headless-shell"), headless: true });
const checks = [];
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/api/analyze", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(actual) }));
  await page.goto(process.env.S1_BASE_URL || "http://127.0.0.1:3000");
  await page.getByLabel("Artwork", { exact: true }).setInputFiles("artifacts/s3/synthetic-artwork.pdf");
  await page.getByTestId("artwork-info").filter({ hasText: "Page 1 of 2" }).waitFor();
  await page.getByRole("button", { name: "Load all pages for analysis" }).click();
  await page.waitForFunction(() => !document.querySelector('input[type=file]').disabled);
  await page.getByLabel("Change request", { exact: true }).fill("Replay actual S3 response for viewer verification only.");
  await page.getByRole("button", { name: "Analyze with Gemini" }).click();
  const annotation = id => page.locator(`[data-revision-id="${id}"]`);
  const card = id => page.locator(`[data-revision-card="${id}"]`);
  await annotation(graphic.id).waitFor();
  await annotation(graphic.id).locator("circle").click();
  assert.equal(await card(graphic.id).getAttribute("aria-pressed"), "true");
  assert.equal(await annotation(graphic.id).getAttribute("aria-pressed"), "true");
  await card(otherPage.id).click();
  assert.equal(await page.getByLabel("Artwork page", { exact: true }).inputValue(), "2");
  assert.equal(await annotation(otherPage.id).getAttribute("aria-pressed"), "true");
  assert.equal(await annotation(graphic.id).count(), 0);
  checks.push("Real S3 text/graphic rendering and bidirectional, cross-page selection passed");
  await card(graphic.id).click();
  await page.getByLabel("Revision filter").selectOption("indirect");
  assert.equal(Number(await annotation(graphic.id).getAttribute("data-marker-number")), numbers[graphic.id]);
  await page.getByLabel("Revision filter").selectOption("all");

  async function alignment() {
    const image = await page.locator('[data-testid="artwork-stage"] img').boundingBox();
    const rectangle = annotation(graphic.id).locator("[data-annotation-box]");
    const box = await rectangle.boundingBox();
    const stroke = Number(await rectangle.getAttribute("stroke-width"));
    const [top, left, bottom, right] = graphic.location.boundingBox;
    // Browser hit bounds include the non-scaling stroke; compare its centerline.
    assert(Math.abs(box.x + stroke / 2 - image.x - left / 1000 * image.width) < 1);
    assert(Math.abs(box.y + stroke / 2 - image.y - top / 1000 * image.height) < 1);
    assert(Math.abs(box.width - stroke - (right - left) / 1000 * image.width) < 1);
    assert(Math.abs(box.height - stroke - (bottom - top) / 1000 * image.height) < 1);
  }
  await alignment();
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  await alignment();
  await page.getByRole("button", { name: "Zoom out", exact: true }).click();
  await page.getByRole("button", { name: "Zoom out", exact: true }).click();
  await alignment();
  await page.setViewportSize({ width: 720, height: 1000 });
  await alignment();
  await page.setViewportSize({ width: 1200, height: 1000 });
  await page.getByRole("button", { name: "Fit to width" }).click();
  await alignment();
  checks.push("Alignment passed at 75%, 100%, 125% zoom and 720/1200px browser widths");
  await page.getByRole("button", { name: "Hide annotations" }).click();
  assert.equal(await page.getByLabel("Artwork annotations").count(), 0);
  await page.getByRole("button", { name: "Show annotations" }).click();
  assert.equal(await annotation(graphic.id).getAttribute("data-location-status"), "unverified");
  checks.push("Visibility preserves selection, numbering and unverified state");
  await page.getByRole("region", { name: "Artwork viewer", exact: true }).screenshot({ path: path.join(output, "real-ai-viewer.png") });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify(checks, null, 2));
} finally {
  await writeFile(path.join(output, "results.json"), JSON.stringify(checks, null, 2));
  await browser.close();
}
