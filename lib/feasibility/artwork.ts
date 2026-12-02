export interface ProcessedArtwork {
  previewUrl: string;
  width: number;
  height: number;
  pageCount: number;
  pageNumber: number;
  mimeType: "image/jpeg";
  base64: string;
  extractedText: string;
}

export async function processArtwork(file: File, pageNumber = 1): Promise<ProcessedArtwork> {
  if (file.size > 20 * 1024 * 1024) throw new Error("Maximum file size is 20 MiB.");
  const canvas = document.createElement("canvas");
  let extractedText = "";
  let pageCount = 1;
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    // Only imported from a browser event; never evaluated during SSR.
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const loadingTask = pdfjs.getDocument({ data: await file.arrayBuffer() });
    const pdf = await loadingTask.promise;
    try {
      pageCount = pdf.numPages;
      if (pageNumber < 1 || pageNumber > pageCount) throw new Error("Invalid page number.");
      const page = await pdf.getPage(pageNumber);
      const original = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(2, 1800 / Math.max(original.width, original.height)) });
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport }).promise;
      const text = await page.getTextContent();
      extractedText = text.items.flatMap(item => "str" in item ? [item.str] : []).join(" ");
    } finally {
      await loadingTask.destroy();
    }
  } else if (["image/png", "image/jpeg"].includes(file.type)) {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d")!;
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
  } else {
    throw new Error("Select a PDF, PNG or JPEG file.");
  }
  const previewUrl = canvas.toDataURL("image/jpeg", 0.9);
  const analysisUrl = canvas.toDataURL("image/jpeg", 0.8);
  return {
    previewUrl, width: canvas.width, height: canvas.height, pageCount, pageNumber,
    mimeType: "image/jpeg", base64: analysisUrl.split(",")[1], extractedText,
  };
}
