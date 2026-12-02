import assert from "node:assert/strict";
import { analyzeRequestSchema, analyzeResponseSchema, boxSchema, revisionSchema } from "../lib/contracts.ts";

const request = {
  email: "Increase weight to 600 g.", totalPages: 2,
  pages: [{ pageNumber: 2, width: 600, height: 800, mimeType: "image/jpeg", base64: "test", extractedText: "480 g" }],
  answers: [],
};
assert.equal(analyzeRequestSchema.parse(request).pages[0].pageNumber, 2);
assert.equal(analyzeRequestSchema.safeParse({ ...request, email: " " }).success, false);
assert.equal(analyzeRequestSchema.safeParse({ ...request, totalPages: 1 }).success, false);
assert.equal(analyzeRequestSchema.safeParse({ ...request, pages: [request.pages[0], request.pages[0]] }).success, false);
assert.equal(boxSchema.safeParse([900, 100, 200, 300]).success, false);
assert.equal(boxSchema.safeParse([0, 0, 1000, 1000]).success, true);
assert.equal(revisionSchema.safeParse({ id: "R1", status: "auto_approved" }).success, false);
assert.equal(analyzeResponseSchema.parse({ success: false, error: { code: "AI_QUOTA", message: "Retry later", retryable: true } }).success, false);
console.log("S2 contract checks passed: request shape, page coverage, boxes, response envelope.");
