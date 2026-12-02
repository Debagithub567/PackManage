import { chromium } from "playwright";
import { createArtworkFixture } from "./fixture.mjs";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

const baseUrl = process.env.S1_BASE_URL || "http://127.0.0.1:3000";
const output = path.resolve("artifacts/s1");
await mkdir(output, { recursive: true });

const fixturePath = await createArtworkFixture(output);
const originalHash = createHash("sha256").update(await readFile(fixturePath)).digest("hex");

const cache = path.join(homedir(), "Library/Caches/ms-playwright");
const folders = await readdir(cache);
const browsers = folders.filter(name => /^chromium_headless_shell-\d+$/.test(name))
  .sort((a, b) => Number(b.split("-").at(-1)) - Number(a.split("-").at(-1)));
const executablePath = process.env.S1_CHROMIUM_PATH || path.join(cache, browsers[0], "chrome-headless-shell-mac-arm64/chrome-headless-shell");
const browser = await chromium.launch({ executablePath, headless: true });
const results = { browser: executablePath, checks: {}, ai: { status: "pending" }, errors: [] };
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 }, acceptDownloads: true });
  page.on("pageerror", error => results.errors.push(error.message));
  await page.goto(baseUrl);
  await page.getByLabel("Artwork", { exact: true }).setInputFiles(fixturePath);
  await page.getByTestId("artwork-info").filter({ hasText: "Page 1 of 2" }).waitFor();
  const firstPage = await page.getByTestId("artwork-info").textContent();
  if (!firstPage.includes("480 g")) throw new Error("PDF text extraction did not find weight");
  results.checks.pdfRenderAndText = "passed";
  await page.getByLabel("Selected page", { exact: true }).selectOption("2");
  await page.getByTestId("artwork-info").filter({ hasText: "Page 2 of 2" }).waitFor();
  results.checks.pdfPageSelection = "passed";
  await page.getByLabel("Selected page", { exact: true }).selectOption("1");
  await page.getByTestId("artwork-info").filter({ hasText: "Page 1 of 2" }).waitFor();

  const image = page.getByAltText("Original selected artwork page");
  const dataUrl = await image.getAttribute("src");
  const jpegPath = path.join(output, "synthetic-artwork.jpg");
  await writeFile(jpegPath, Buffer.from(dataUrl.split(",")[1], "base64"));
  await page.screenshot({ path: path.join(output, "pdf-preview.png"), fullPage: true });
  const email = "Increase net weight from 480 g to 600 g. Change the flavour from peach to orange. Replace honey with date syrup. Keep the ORCHARD brand logo unchanged.";
  await page.getByLabel("Change request", { exact: true }).fill(email);
  const responsePromise = page.waitForResponse(r => r.url().endsWith("/api/analyze") && r.request().method() === "POST", { timeout: 90000 });
  await page.getByRole("button", { name: "Analyze with Gemini" }).click();
  const response = await responsePromise;
  const data = await response.json();
  // Adapt the stable S2 response for the historical S1 rendering/export checks.
  const body = data.success ? { model: data.model, elapsedMs: data.elapsedMs, proposal: {
    revisions: data.analysis.revisions.map(r => ({ ...r, boundingBox: r.location.boundingBox })),
    questions: data.analysis.clarifications.map(q => q.question),
  } } : { error: data.error?.message };
  if (response.ok()) {
    await page.getByTestId("proposal").waitFor();
    await writeFile(path.join(output, "live-analysis.json"), JSON.stringify(data, null, 2));
    if (!body.proposal.revisions.some(r => r.elementType === "text" && r.boundingBox)) throw new Error("No textual location returned");
    if (!body.proposal.revisions.some(r => r.elementType === "graphic" && r.boundingBox)) throw new Error("No graphical location returned");
    if (!body.proposal.revisions.some(r => r.kind === "indirect")) throw new Error("No indirect change returned");
    if (!body.proposal.questions.length) throw new Error("Missing-information questions were not returned");
    const nutrition = body.proposal.revisions.filter(r => /nutrit|energy/i.test(r.element));
    if (nutrition.some(r => r.newValue !== null)) throw new Error("AI supplied unauthorized nutrition replacement");
    results.checks.structuredMultimodalAnalysis = "passed";
    results.checks.textAndGraphicBoxesReturned = "passed; visual inspection required";
    results.checks.missingInformation = "passed; nutrition not fabricated";
    results.ai = {
      status: "response_received_needs_semantic_and_location_review",
      model: body.model,
      elapsedMs: body.elapsedMs,
      revisions: body.proposal.revisions.length,
      textBoxes: body.proposal.revisions.filter(r => r.elementType === "text" && r.boundingBox).length,
      graphicBoxes: body.proposal.revisions.filter(r => r.elementType === "graphic" && r.boundingBox).length,
      questions: body.proposal.questions,
    };
    await page.screenshot({ path: path.join(output, "live-annotations.png"), fullPage: true });
  } else {
    await page.locator("p[role=alert]").waitFor();
    results.ai = { status: "blocked", httpStatus: response.status(), message: body.error };
  }

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export test draft PDF" }).click();
  const download = await downloadPromise;
  const exportedPath = path.join(output, download.suggestedFilename());
  await download.saveAs(exportedPath);
  if (!(await readFile(exportedPath)).subarray(0, 5).equals(Buffer.from("%PDF-"))) throw new Error("Invalid exported PDF");
  results.checks.pdfDownload = "passed";
  await page.getByLabel("Artwork", { exact: true }).setInputFiles(exportedPath);
  await page.getByTestId("artwork-info").filter({ hasText: "Page 1 of 2" }).waitFor();
  if (!(await page.getByTestId("artwork-info").textContent()).includes("NOT APPROVED")) throw new Error("Export lost draft label");
  results.checks.pdfReopen = "passed";
  await page.getByLabel("Selected page", { exact: true }).selectOption("2");
  await page.getByTestId("artwork-info").filter({ hasText: "Page 2 of 2" }).waitFor();
  results.checks.pdfBriefPage = "passed";
  await page.getByLabel("Artwork", { exact: true }).setInputFiles(jpegPath);
  await page.getByTestId("artwork-info").filter({ hasText: "Page 1 of 1" }).waitFor();
  results.checks.jpegUpload = "passed";
  const png = await page.evaluate(async () => {
    const image = document.querySelector("img");
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    canvas.getContext("2d").drawImage(image, 0, 0);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.getByLabel("Artwork", { exact: true }).setInputFiles({ name: "artwork.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
  await page.getByTestId("artwork-info").filter({ hasText: "Page 1 of 1" }).waitFor();
  results.checks.pngUpload = "passed";
  const finalHash = createHash("sha256").update(await readFile(fixturePath)).digest("hex");
  if (originalHash !== finalHash) throw new Error("Original artwork changed");
  results.checks.originalPreserved = "passed";
  if (results.errors.length) throw new Error("Browser errors occurred");
  console.log(JSON.stringify(results, null, 2));
} finally {
  await writeFile(path.join(output, "results.json"), JSON.stringify(results, null, 2));
  await browser.close();
}
