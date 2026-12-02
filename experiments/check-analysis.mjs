import assert from "node:assert/strict";
import { normalizeAnalysis } from "../lib/ai/normalize.ts";
import { initializeReview } from "../lib/workspace.ts";

const request = { email: "Replace honey with date syrup.", totalPages: 2,
  pages: [{ pageNumber: 1, width: 600, height: 800, mimeType: "image/jpeg", base64: "fixture", extractedText: "Made with honey" }], answers: [] };
const proposal = { productName: null, revisions: [{ id: "R1", element: "Marketing claim", elementType: "text", kind: "indirect",
  operation: "replace", currentValue: "Made with honey", newValue: "Made with date syrup", instruction: "Use new copy", reason: "Recipe changed", evidence: "Made with honey",
  sources: [{ type: "email", referenceId: "L1", quote: "Replace honey with date syrup." }],
  location: { pageNumber: 1, description: "Front claim", boundingBox: [100, 100, 200, 300] }, clarificationIds: [],
  status: "accepted", reviewNote: "AI cannot approve" }], clarifications: [], conflicts: [], protectedElements: [], dependencies: [], warnings: [] };
const result = normalizeAnalysis(proposal, request);
assert.equal(result.revisions[0].newValue, null, "Unsupported marketing copy must remain unknown");
assert.equal(result.revisions[0].status, "pending");
assert.equal(result.revisions[0].location.status, "unverified");
assert(result.clarifications.some(q => q.blocking && q.targets[0]?.revisionId === "R1"));
assert(result.warnings.some(w => w.includes("Only pages 1 of 2")));
const callout = structuredClone(proposal);
callout.revisions[0].element = "Honey callout";
callout.conflicts = [{ id: "C1", description: "Existing values disagree", revisionIds: ["R1"], blocking: false }];
assert.equal(normalizeAnalysis(callout, request).revisions[0].newValue, null);
assert.equal(normalizeAnalysis(callout, request).conflicts[0].blocking, true);
const invalidBox = structuredClone(proposal);
invalidBox.revisions[0].location.boundingBox = [500, 400, 100, 200];
assert.equal(normalizeAnalysis(invalidBox, request).revisions[0].location.boundingBox, null);
const badSource = structuredClone(proposal);
badSource.revisions[0].sources[0].quote = "A fabricated instruction";
assert.throws(() => normalizeAnalysis(badSource, request), /source reference/);
const brokenLink = structuredClone(proposal);
brokenLink.revisions[0].clarificationIds = ["missing"];
assert.throws(() => normalizeAnalysis(brokenLink, request), /unknown clarification/);

const answeredRequest = { ...request, answers: [{ id: "Q1", questionId: "Q1", question: "Approved claim?", answer: "Sweetened with date syrup" }] };
const answeredProposal = structuredClone(proposal);
answeredProposal.revisions[0].newValue = "Sweetened with date syrup";
answeredProposal.revisions[0].sources = [{ type: "answer", referenceId: "Q1", quote: "Sweetened with date syrup" }];
const answered = normalizeAnalysis(answeredProposal, answeredRequest);
assert.equal(answered.revisions[0].newValue, "Sweetened with date syrup");
const initialized = initializeReview(answered, answeredRequest.answers);
assert.equal(initialized.clarifications.find(q => q.id === "Q1").answer, "Sweetened with date syrup");
assert.equal(initialized.revisions[0].status, "pending");
console.log("S3 normalization checks passed: sources, links, unverified locations, missing values, supplied answers.");
