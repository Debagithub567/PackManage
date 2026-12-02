import { jsPDF } from "jspdf";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

// Synthetic INPUT only; no analysis result or target box is supplied to Gemini.
export async function createArtworkFixture(directory, extraLandscapePage = false) {
  await mkdir(directory, { recursive: true });
  const pdf = new jsPDF({ unit: "pt", format: [600, 800] });
  pdf.setFillColor(248, 245, 236); pdf.rect(0, 0, 600, 800, "F");
  pdf.setFontSize(38); pdf.text("ORCHARD", 65, 95);
  pdf.setFontSize(28); pdf.text("Peach oat snack", 65, 150);
  pdf.setFontSize(18); pdf.text("Made with honey", 65, 195);
  pdf.setFillColor(246, 157, 85); pdf.circle(280, 340, 88, "F");
  pdf.setFillColor(244, 137, 85); pdf.circle(345, 340, 88, "F");
  pdf.setDrawColor(184, 88, 45); pdf.setLineWidth(3); pdf.line(310, 265, 310, 405);
  pdf.setFillColor(53, 124, 62); pdf.ellipse(340, 235, 44, 14, "F");
  pdf.setFontSize(20); pdf.text("Ingredients: oats, peach, honey, oil.", 65, 510);
  pdf.setFontSize(16); pdf.text("Nutrition per 100 g: energy 400 kcal", 65, 555);
  pdf.setFontSize(30); pdf.text("480 g", 65, 680);
  pdf.setFontSize(12); pdf.text("SYNTHETIC TEST ARTWORK - NOT A REAL PRODUCT", 65, 750);
  pdf.addPage([600, 800]); pdf.setTextColor(0); pdf.setFillColor(0);
  pdf.setFontSize(26); pdf.text("Back panel", 65, 100);
  pdf.setFontSize(18); pdf.text("Peach and honey oat snack.", 65, 170);
  pdf.text("Net weight 480 g", 65, 220);
  pdf.text("Product barcode", 65, 400);
  for (let i = 0; i < 28; i++) pdf.rect(65 + i * 6, 420, i % 3 === 0 ? 4 : 2, 65, "F");
  pdf.setFontSize(12); pdf.text("TEST BARCODE - NOT VALID FOR SALE", 65, 510);
  if (extraLandscapePage) {
    pdf.addPage([800, 600], "landscape");
    pdf.setFontSize(24); pdf.text("Landscape technical-check page 3", 65, 90);
    pdf.text("Net weight 480 g", 65, 170);
  }
  const file = path.join(directory, "synthetic-artwork.pdf");
  await writeFile(file, Buffer.from(pdf.output("arraybuffer")));
  return file;
}
