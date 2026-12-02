import { processArtwork } from "./feasibility/artwork";
import type { WorkspaceServices } from "./frontend";

// Reuse the S1 browser pipeline and adapt to the stable document contract.
export const prepareArtwork: WorkspaceServices["processArtwork"] = async (file, selectedPages = [1]) => {
  const selection = [...new Set(selectedPages)];
  if (!selection.length || selection.length > 4 || selection.some(n => !Number.isInteger(n) || n < 1)) throw new Error("Select 1–4 valid artwork pages.");
  const first = await processArtwork(file, selection[0]);
  if (selection.some(n => n > first.pageCount)) throw new Error("Selected page is outside the artwork document.");
  const pages = [first];
  for (const number of selection.slice(1)) pages.push(await processArtwork(file, number));
  return {
    originalFile: file, fileName: file.name, totalPages: first.pageCount,
    pages: pages.map(({ pageCount: _count, ...page }) => page),
  };
};
