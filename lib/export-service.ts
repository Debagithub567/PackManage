import type { ArtworkDocument } from "./contracts";
import type { WorkspaceServices } from "./frontend";
import { packageFilename } from "./export/package-data";

let fontPromise: Promise<string> | undefined;
async function loadFont() {
  if (!fontPromise) fontPromise = (async () => {
    const response = await fetch("/fonts/NotoSans-Regular.ttf");
    if (!response.ok) throw new Error("PDF font could not load. Check your connection and retry export.");
    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = "";
    for (let index = 0; index < bytes.length; index += 8192) binary += String.fromCharCode(...bytes.subarray(index, index + 8192));
    return btoa(binary);
  })().catch(error => { fontPromise = undefined; throw error; });
  return fontPromise;
}
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = filename; document.body.appendChild(link);
  try { link.click(); } finally { link.remove(); setTimeout(() => URL.revokeObjectURL(url), 30_000); }
}
// Called through useWorkspace: it owns explicit finalization and duplicate-export guards.
export const exportDesignerPackage: WorkspaceServices["exportPackage"] = async input => {
  const [{ createDesignerPdf }, font] = await Promise.all([import("./export/designer-pdf"), loadFont()]);
  const blob = createDesignerPdf(input, font);
  downloadBlob(blob, packageFilename(input.analysis.productName, input.mode, input.content));
};
export function downloadOriginalArtwork(artwork: ArtworkDocument) {
  downloadBlob(artwork.originalFile, artwork.originalFile.name.replace(/[\\/\u0000-\u001f]/g, "_") || "Original-artwork");
}
