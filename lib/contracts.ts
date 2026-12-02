import { z } from "zod";

const id = z.string().trim().min(1);
const text = z.string().trim().min(1);
export const boxSchema = z.tuple([
  z.number().min(0).max(1000), z.number().min(0).max(1000),
  z.number().min(0).max(1000), z.number().min(0).max(1000),
]).refine(([top, left, bottom, right]) => top < bottom && left < right, "Invalid box order");

export const sourceSchema = z.object({
  type: z.enum(["email", "answer"]), referenceId: id, quote: text,
});
export const locationSchema = z.object({
  pageNumber: z.number().int().positive().nullable(),
  description: z.string(),
  boundingBox: boxSchema.nullable(),
  status: z.enum(["unverified", "matched", "user_verified"]),
});
export const revisionSchema = z.object({
  id, element: text,
  elementType: z.enum(["text", "graphic", "layout"]),
  kind: z.enum(["direct", "indirect"]),
  operation: z.enum(["replace", "remove", "add", "review"]),
  currentValue: z.string().nullable(), newValue: z.string().nullable(),
  instruction: z.string(), reason: text, evidence: z.string(),
  sources: z.array(sourceSchema), location: locationSchema,
  clarificationIds: z.array(id),
  status: z.enum(["pending", "accepted", "edited", "rejected"]),
  reviewNote: z.string(),
});
export const clarificationSchema = z.object({
  id, question: text, reason: text,
  revisionIds: z.array(id), blocking: z.boolean(),
  // Only explicit targets receive a local replacement. Other answers need review.
  targets: z.array(z.object({ revisionId: id, field: z.enum(["newValue", "instruction"]) })),
  answer: z.string(), status: z.enum(["unanswered", "answered", "deferred"]),
  resolution: z.enum(["open", "resolved"]),
});
export const conflictSchema = z.object({
  id, description: text, revisionIds: z.array(id), blocking: z.boolean(),
  resolutionNote: z.string(),
});
export const protectionSchema = z.object({
  id, element: text, reason: z.string(), location: locationSchema,
  status: z.enum(["pending", "confirmed", "excluded"]),
});
export const analysisSchema = z.object({
  productName: z.string().nullable(),
  revisions: z.array(revisionSchema).max(100),
  clarifications: z.array(clarificationSchema).max(50),
  conflicts: z.array(conflictSchema).max(50),
  protectedElements: z.array(protectionSchema).max(50),
  // Nonblocking, explicitly authorized future actions, e.g. new barcode supply.
  dependencies: z.array(z.object({
    id, description: text, revisionIds: z.array(id), nextAction: text,
    sources: z.array(sourceSchema),
  })).max(50),
  warnings: z.array(z.string()),
});
export const analysisPageSchema = z.object({
  pageNumber: z.number().int().positive(), width: z.number().int().positive(),
  height: z.number().int().positive(), mimeType: z.enum(["image/jpeg", "image/png"]),
  base64: text, extractedText: z.string().max(30000),
});
export const analyzeRequestSchema = z.object({
  email: z.string().trim().min(1).max(12000),
  totalPages: z.number().int().positive(),
  pages: z.array(analysisPageSchema).min(1).max(4),
  answers: z.array(z.object({
    id, questionId: id, question: text, answer: text,
  })).max(50),
}).refine(request => new Set(request.pages.map(page => page.pageNumber)).size === request.pages.length &&
  request.pages.every(page => page.pageNumber <= request.totalPages), "Invalid page selection");

export const analyzeResponseSchema = z.discriminatedUnion("success", [
  z.object({ success: z.literal(true), analysis: analysisSchema, model: text, elapsedMs: z.number().nonnegative() }),
  z.object({ success: z.literal(false), error: z.object({ code: text, message: text, retryable: z.boolean() }) }),
]);

export type BoundingBox = z.infer<typeof boxSchema>;
export type SourceReference = z.infer<typeof sourceSchema>;
export type ArtworkLocation = z.infer<typeof locationSchema>;
export type Revision = z.infer<typeof revisionSchema>;
export type Clarification = z.infer<typeof clarificationSchema>;
export type Conflict = z.infer<typeof conflictSchema>;
export type ProtectedElement = z.infer<typeof protectionSchema>;
export type Analysis = z.infer<typeof analysisSchema>;
export type AnalysisPage = z.infer<typeof analysisPageSchema>;
export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;
export type AnalyzeResponse = z.infer<typeof analyzeResponseSchema>;

// These browser-only objects never cross the API boundary.
export interface ArtworkPage extends AnalysisPage { previewUrl: string }
export interface ArtworkDocument {
  fileName: string;
  originalFile: File;
  totalPages: number;
  pages: ArtworkPage[]; // Selected pages only, using original page numbers.
}
export interface Blocker { entityId: string; message: string }
export interface ReviewSummary {
  direct: number; indirect: number; conflicts: number;
  unresolvedQuestions: number; approved: number; pending: number; rejected: number;
}
export type RevisionEdit = Pick<Revision, "newValue" | "instruction" | "operation" | "reviewNote">;
export type Screen = "create" | "review" | "package";
