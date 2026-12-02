import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { analyzeResponseSchema } from "../lib/contracts.ts";
import { createArtworkFixture } from "./fixture.mjs";

const output = path.resolve("artifacts/s3");
await mkdir(output, { recursive: true });
const fixture = await createArtworkFixture(output);
const cache = path.join(homedir(), "Library/Caches/ms-playwright");
const folders = (await readdir(cache)).filter(name => /^chromium_headless_shell-\d+$/.test(name))
  .sort((a, b) => Number(b.split("-").at(-1)) - Number(a.split("-").at(-1)));
const executablePath = process.env.S1_CHROMIUM_PATH || path.join(cache, folders[0], "chrome-headless-shell-mac-arm64/chrome-headless-shell");
const browser = await chromium.launch({ executablePath, headless: true });
const results = [];
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 } });
  const browserErrors = [];
  page.on("pageerror", e => browserErrors.push(e.message));
  await page.goto(process.env.S1_BASE_URL || "http://127.0.0.1:3000");
  await page.getByLabel("Artwork", { exact: true }).setInputFiles(fixture);
  await page.getByTestId("artwork-info").filter({ hasText: "Page 1 of 2" }).waitFor();
  await page.getByRole("button", { name: "Load all pages for analysis" }).click();
  await page.getByRole("button", { name: "Load all pages for analysis" }).isEnabled();
  await page.waitForFunction(() => !document.querySelector('input[type=file]').disabled);

  async function run(name, email) {
    await page.getByLabel("Change request", { exact: true }).fill(email);
    const waiting = page.waitForResponse(r => r.url().endsWith("/api/analyze") && r.request().method() === "POST", { timeout: 90000 });
    await page.getByRole("button", { name: "Analyze with Gemini" }).click();
    const response = await waiting;
    const body = analyzeResponseSchema.parse(await response.json());
    await writeFile(path.join(output, `${name}.json`), JSON.stringify(body, null, 2));
    assert(body.success, `${name}: ${JSON.stringify(body)}`);
    await page.getByTestId("workspace-state").filter({ hasText: "Workspace: review" }).waitFor();
    const rendered = JSON.parse(await page.getByTestId("proposal").textContent());
    assert.equal(rendered.revisions.length, body.analysis.revisions.length, "Controller must consume the actual response");
    assert(body.analysis.revisions.every(r => r.status === "pending" && r.location.status === "unverified"));
    const request = response.request().postDataJSON();
    assert.equal(request.pages.length, 2);
    assert(request.pages.every(p => !p.previewUrl && !p.originalFile));
    results.push({ name, model: body.model, elapsedMs: body.elapsedMs, revisions: body.analysis.revisions.length,
      direct: body.analysis.revisions.filter(r => r.kind === "direct").length,
      indirect: body.analysis.revisions.filter(r => r.kind === "indirect").length,
      questions: body.analysis.clarifications.length, conflicts: body.analysis.conflicts.length,
      dependencies: body.analysis.dependencies.length });
    return { body, request };
  }

  const complete = await run("complete", "Hi team, please increase net weight from 480 g to 600 g.\nChange peach flavour to orange and replace honey with date syrup.\nUpdate the marketing tagline; the approved replacement copy and nutrition values are not ready.\nKeep the ORCHARD brand logo unchanged.");
  assert(complete.body.analysis.revisions.some(r => r.kind === "direct" && r.newValue?.includes("600")));
  assert(complete.body.analysis.revisions.some(r => r.kind === "indirect" && r.elementType === "graphic" && r.location.boundingBox));
  assert(complete.body.analysis.revisions.filter(r => /weight/i.test(r.element)).some(r => r.location.pageNumber === 2), "Repeated weight on page 2 must be represented");
  assert(complete.body.analysis.revisions.some(r => r.elementType === "text" && r.location.boundingBox));
  assert(complete.body.analysis.clarifications.some(q => /nutrit/i.test(q.question)));
  assert(complete.body.analysis.revisions.filter(r => /nutrit|tagline|marketing|claim|callout/i.test(r.element)).every(r => r.newValue === null));
  assert(complete.body.analysis.protectedElements.some(p => /ORCHARD|brand|logo/i.test(p.element)));
  await page.screenshot({ path: path.join(output, "complete-annotations.png"), fullPage: true });

  const dynamic = await run("dynamic-conflict", "Please increase net weight to 700 g. The existing net weight is 500 g.\nKeep ORCHARD branding, peach flavour, the peach illustration, recipe and marketing claims unchanged.\nRemove the existing barcode and leave its area blank for now. Product team will supply the new GS1 barcode next week.");
  assert(dynamic.body.analysis.revisions.some(r => r.newValue?.includes("700")));
  assert(!dynamic.body.analysis.revisions.some(r => r.newValue?.includes("600")));
  assert(dynamic.body.analysis.conflicts.some(c => c.blocking), "Existing 500 g vs observed 480 g must require human resolution");
  assert(dynamic.body.analysis.dependencies.length > 0, "Future barcode supply must be a dependency");
  assert(dynamic.body.analysis.revisions.some(r => /barcode/i.test(r.element) && r.operation === "remove" && r.newValue === null));
  assert(!dynamic.body.analysis.clarifications.some(q => q.blocking && /barcode/i.test(q.question)), "Authorized blank barcode must not require the future number now");

  // Reuse a recorded answer through the same client service endpoint.
  const answerRequest = { ...complete.request, answers: [{ id: "ANSWER-1", questionId: "OLD-Q1", question: "Approved replacement tagline?", answer: "Simply orchard goodness" }] };
  const supplied = await page.evaluate(async request => {
    const response = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request) });
    return response.json();
  }, answerRequest);
  const suppliedResult = analyzeResponseSchema.parse(supplied);
  await writeFile(path.join(output, "supplied-answer.json"), JSON.stringify(suppliedResult, null, 2));
  assert(suppliedResult.success, JSON.stringify(suppliedResult));
  assert(suppliedResult.analysis.revisions.some(r => r.newValue === "Simply orchard goodness" && r.sources.some(s => s.type === "answer" && s.referenceId === "ANSWER-1")));
  assert(suppliedResult.analysis.clarifications.some(q => q.id === "ANSWER-1" && q.answer === "Simply orchard goodness"));
  results.push({ name: "supplied-answer", model: suppliedResult.model, elapsedMs: suppliedResult.elapsedMs, result: "Exact authorized copy and answer source retained" });
  assert.deepEqual(browserErrors, []);
  console.log(JSON.stringify(results, null, 2));
} finally {
  await writeFile(path.join(output, "results.json"), JSON.stringify(results, null, 2));
  await browser.close();
}
