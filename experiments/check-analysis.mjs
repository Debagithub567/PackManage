import assert from "node:assert/strict";
import { normalizeAnalysis } from "../lib/ai/normalize.ts";
import { initializeReview } from "../lib/workspace.ts";

const request = { email: "Replace honey with date syrup.", totalPages: 2,
  pages: [{ pageNumber: 1, width: 600, height: 800, mimeType: "image/jpeg", base64: "fixture", extractedText: "Made with honey" }], answers: [] };
const proposal = { productName: null, revisions: [{ id: "R1", element: "Marketing claim", elementType: "text", kind: "indirect",
  artworkMatch: "located", requestedCurrentValue: null, operation: "replace", currentValue: "Made with honey", newValue: "Made with date syrup", instruction: "Use new copy", reason: "Recipe changed", evidence: "Made with honey",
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

// Acceptance regression: an explicit pack target survives formatting/classification.
const weightRequest = { ...request, email: "We're increasing the current 380 g granola pack to 500 g.", totalPages: 1 };
const weightProposal = structuredClone(proposal);
Object.assign(weightProposal.revisions[0], {
  element: "Net weight claim", currentValue: "380 g", newValue: "500g", evidence: "380 g",
  instruction: "Replace 380 g with 500 g.",
  sources: [{ type: "email", referenceId: "L1", quote: weightRequest.email }],
});
for (const newValue of ["500g", null]) {
  weightProposal.revisions[0].newValue = newValue;
  weightProposal.revisions[0].clarificationIds = ["Q-weight"];
  weightProposal.clarifications = [{ id: "Q-weight", question: "What is the authorized replacement weight?", reason: "Replacement missing",
    revisionIds: ["R1"], targets: [{ revisionId: "R1", field: "newValue" }], blocking: true }];
  const normalized = normalizeAnalysis(weightProposal, weightRequest);
  assert.equal(normalized.revisions[0].newValue, "500 g");
  assert.equal(normalized.clarifications.length, 0, "Do not ask for an explicitly supplied pack weight");
  assert.equal(normalized.revisions[0].location.boundingBox.length, 4);
}
// An unlocated element can still have a known replacement; only location is missing.
weightProposal.revisions[0].artworkMatch = "not_found";
const missingWeight = normalizeAnalysis(weightProposal, weightRequest);
assert.equal(missingWeight.revisions[0].newValue, "500 g");
assert.equal(missingWeight.revisions[0].currentValue, null);
assert.equal(missingWeight.revisions[0].location.boundingBox, null);
assert(missingWeight.clarifications.some(q => q.blocking && !q.targets.length));

const claimRequest = { ...request, totalPages: 1, email: 'Remove "6 plant-based foods" from the front panel.' };
const claimProposal = structuredClone(proposal);
Object.assign(claimProposal.revisions[0], {
  element: "6 plant-based foods claim", requestedCurrentValue: "6 plant-based foods", artworkMatch: "located",
  currentValue: "Natural Plant-Based", newValue: null, operation: "remove",
  sources: [{ type: "email", referenceId: "L1", quote: claimRequest.email }],
});
const missingClaim = normalizeAnalysis(claimProposal, claimRequest);
assert.equal(missingClaim.revisions[0].currentValue, null, "Do not substitute a similar claim");
assert.equal(missingClaim.revisions[0].location.pageNumber, null);
assert.equal(missingClaim.revisions[0].location.boundingBox, null);
assert.match(missingClaim.revisions[0].location.description, /Not located/);
assert(!missingClaim.revisions[0].instruction.includes("Natural Plant-Based"));
assert(missingClaim.clarifications.some(q => q.blocking && q.revisionIds.includes("R1")));
// Explicit same-claim replacement remains valid, with no fabricated mismatch.
claimProposal.revisions[0].currentValue = "6 plant-based foods";
assert.equal(normalizeAnalysis(claimProposal, claimRequest).revisions[0].currentValue, "6 plant-based foods");
console.log("Acceptance normalization regressions passed: explicit 380→500 g, formatting/null recovery, no redundant weight question, missing/similar claims remain unlocated.");
const ambiguousWeight = structuredClone(weightProposal);
ambiguousWeight.revisions[0].artworkMatch = "located";
ambiguousWeight.revisions[0].newValue = null;
const ambiguousEmail = "Change pack weight to 500 g or to 600 g.";
ambiguousWeight.revisions[0].sources[0].quote = ambiguousEmail;
assert.equal(normalizeAnalysis(ambiguousWeight, { ...weightRequest, email: ambiguousEmail }).revisions[0].newValue, null, "Do not recover an ambiguous target weight");

const addition = structuredClone(proposal);
addition.revisions[0] = { ...addition.revisions[0], element: "New badge", operation: "add", newValue: "New badge", currentValue: "Hallucinated existing badge", artworkMatch: "located", location: { pageNumber: 1, boundingBox: [800,500,900,800], description: "Proposed placement in the blank front footer." }, sources: [{ type: "email", referenceId: "L1", quote: "Add New badge in the blank front footer." }] };
const proposed = normalizeAnalysis(addition, { ...request, email: "Add New badge in the blank front footer." });
assert.equal(proposed.revisions[0].currentValue, null);
assert.deepEqual(proposed.revisions[0].location.boundingBox, [800,500,900,800]);
addition.revisions[0].artworkMatch = "uncertain";
assert.equal(normalizeAnalysis(addition, { ...request, email: "Add New badge in the blank front footer." }).revisions[0].location.boundingBox, null);
