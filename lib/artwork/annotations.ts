import { boxSchema } from "../contracts.ts";
import type { BoundingBox, Revision } from "../contracts.ts";

export type MarkerNumbers = Readonly<Record<string, number>>;

// Always pass the FULL analysis list in its canonical order, never a filtered,
// page-specific, or sorted display list. Decisions never remove these records.
export function numberRevisions(revisions: readonly Pick<Revision, "id">[]): MarkerNumbers {
  return Object.fromEntries(revisions.map((revision, index) => [revision.id, index + 1]));
}

export function toRectangle(box: BoundingBox, width: number, height: number) {
  const [top, left, bottom, right] = box;
  return { x: left / 1000 * width, y: top / 1000 * height,
    width: (right - left) / 1000 * width, height: (bottom - top) / 1000 * height };
}

export function pageAnnotations(revisions: readonly Revision[], pageNumber: number) {
  return revisions.filter(revision => revision.status !== "rejected" &&
    revision.location.pageNumber === pageNumber && boxSchema.safeParse(revision.location.boundingBox).success);
}
