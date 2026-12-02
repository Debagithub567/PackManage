import assert from "node:assert/strict";
import { analysisSchema } from "../lib/contracts.ts";
import { decideRevision, editRevision, emailLines, finalizationBlockers, initializeReview, reviewSummary, updateQuestion, verifyLocation } from "../lib/workspace.ts";

const revision = {
  id: "R1", element: "Net weight", elementType: "text", kind: "direct",
  operation: "replace", currentValue: "480 g", newValue: "600 g",
  instruction: "Replace the net weight with 600 g.", reason: "Email request", evidence: "480 g",
  sources: [{ type: "email", referenceId: "L1", quote: "Increase weight to 600 g." }],
  location: { pageNumber: 1, description: "Front bottom", boundingBox: [800, 100, 900, 300], status: "unverified" },
  clarificationIds: [], status: "pending", reviewNote: "",
};
const initial = analysisSchema.parse({ productName: "Test", revisions: [revision], clarifications: [], conflicts: [], protectedElements: [], dependencies: [], warnings: [] });
const copy = value => structuredClone(value);

assert.throws(() => decideRevision(initial, "R1", "accept"), /Verify/);
let analysis = verifyLocation(initial, "R1", 1);
analysis = decideRevision(analysis, "R1", "accept");
assert.equal(reviewSummary(analysis).approved, 1);
assert.equal(finalizationBlockers(analysis).length, 0);
assert.equal(initial.revisions[0].status, "pending", "Original state must not mutate");

analysis = editRevision(analysis, "R1", { newValue: null, instruction: "Await new weight", operation: "replace", reviewNote: "" });
assert.equal(analysis.revisions[0].status, "pending");
assert.throws(() => decideRevision(analysis, "R1", "accept"), /replacement/);
assert.throws(() => decideRevision(analysis, "R1", "reject"), /Explain/);
analysis = decideRevision(analysis, "R1", "reject", "Request withdrawn by product team.");
assert.equal(reviewSummary(analysis).rejected, 1);

analysis = copy(initial);
analysis.clarifications.push({ id: "Q1", question: "Approved weight?", reason: "Unknown", revisionIds: ["R1"],
  targets: [{ revisionId: "R1", field: "newValue" }], blocking: true, answer: "", status: "unanswered", resolution: "open" });
analysis.revisions[0].clarificationIds = ["Q1"];
for (const acknowledgement of ["yup i know", "OK", "yes", "noted"]) {
  assert.throws(() => updateQuestion(analysis, "Q1", "answer", acknowledgement), /specific replacement/);
}
const staleAnswer = copy(analysis);
staleAnswer.clarifications[0] = { ...staleAnswer.clarifications[0], answer: "yup i know", status: "answered", resolution: "resolved" };
assert.throws(() => updateQuestion(staleAnswer, "Q1", "apply"), /specific replacement/);
assert.throws(() => updateQuestion(staleAnswer, "Q1", "resolve"), /specific replacement/);
assert(finalizationBlockers(staleAnswer).some(b => b.entityId === "Q1"));
analysis.revisions.push({ ...copy(revision), id: "R2", element: "Unrelated claim", newValue: "Unchanged" });
analysis = updateQuestion(analysis, "Q1", "answer", "700 g");
assert.equal(analysis.clarifications[0].resolution, "open", "Recording an answer does not resolve it");
analysis = updateQuestion(analysis, "Q1", "apply");
assert.equal(analysis.revisions[0].newValue, "700 g");
assert.equal(analysis.clarifications[0].resolution, "open", "Applying an answer still requires explicit resolution");
analysis = updateQuestion(analysis, "Q1", "resolve");
assert.equal(analysis.clarifications[0].resolution, "resolved");
assert.equal(analysis.revisions[1].newValue, "Unchanged", "Do not overwrite unrelated values");
assert.equal(analysis.revisions[0].status, "pending");
assert.equal(analysis.revisions[0].sources.at(-1).type, "answer");
analysis = updateQuestion(analysis, "Q1", "defer");
assert(finalizationBlockers(analysis).some(b => b.entityId === "Q1"));

analysis = copy(initial);
analysis.revisions[0] = { ...analysis.revisions[0], operation: "remove", newValue: null, instruction: "Remove barcode and leave its area blank." };
analysis.dependencies.push({ id: "D1", description: "New barcode arrives later", revisionIds: ["R1"], nextAction: "Product team supplies new barcode.", sources: [] });
analysis = verifyLocation(analysis, "R1", 1);
analysis = decideRevision(analysis, "R1", "accept");
assert.equal(finalizationBlockers(analysis).length, 0, "Authorized removal needs no fabricated replacement");
analysis = editRevision(analysis, "R1", { operation: "review", newValue: null,
  instruction: "Designer to check contrast against the approved orange asset before layout handoff.", reviewNote: "Nonblocking designer check; no replacement copy required." }, true);
assert.equal(analysis.revisions[0].status, "edited", "A documented actionable review needs no replacement value");
assert.equal(finalizationBlockers(analysis).length, 0);
analysis.conflicts.push({ id: "C1", description: "Existing values disagree", revisionIds: ["R1"], blocking: true, resolutionNote: "" });
analysis.protectedElements.push({ id: "P1", element: "Logo", reason: "Preserve", location: copy(revision.location), status: "pending" });
assert(finalizationBlockers(analysis).some(b => b.entityId === "C1"));
assert(!finalizationBlockers(analysis).some(b => b.entityId === "P1"), "Protection confirmation is part of generation");
analysis = initializeReview(analysis);
assert.equal(analysis.revisions[0].status, "pending");
assert.equal(analysis.revisions[0].location.status, "unverified");
assert.deepEqual(emailLines(" First line\r\n\nSecond line "), [{ id: "L1", text: "First line" }, { id: "L2", text: "Second line" }]);
console.log("S2 review checks passed: human decisions, locations, targeted answers, blockers, removal, fresh analysis reset.");

assert(finalizationBlockers({ ...initial, revisions: [] }).some(b => b.entityId === "workspace"));
for (const description of ["Not located", "Unknown", "Not located: weight. Confirm the intended element."]) {
  assert.throws(() => verifyLocation(initial, "R1", 1, description), /meaningful page-specific/);
}
const textLocated = verifyLocation(initial, "R1", 1, "Front panel lower left, immediately below the product name.");
assert.equal(textLocated.revisions[0].location.boundingBox, null);

const { reviewIssue, generationAnalysis } = await import("../lib/workspace.ts");
const pages = [{ pageNumber: 1 }];
let simple = reviewIssue(initial, "R1", "approve", "", pages);
assert.equal(simple.revisions[0].status, "accepted");
assert.equal(simple.revisions[0].reviewNote, "");
assert.equal(simple.revisions[0].location.status, "user_verified");
const tricky = copy(initial);
tricky.revisions.push({ ...copy(revision), id: "R2" });
tricky.clarifications.push({ id: "Q", question: "What is the approved weight?", reason: "Missing", revisionIds: ["R1", "R2"], targets: [{ revisionId: "R1", field: "newValue" }, { revisionId: "R2", field: "newValue" }], blocking: true, answer: "", status: "unanswered", resolution: "open" });
assert.throws(() => reviewIssue(tricky, "R1", "approve", "yup i know", pages), /specific replacement/);
let reviewed = reviewIssue(tricky, "R1", "delete", "", pages);
assert(finalizationBlockers(reviewed).some(b => b.entityId === "Q"), "Shared requirements remain until retained issues are reviewed");
reviewed = reviewIssue(reviewed, "R2", "approve", "700 g", pages);
assert.equal(reviewed.revisions[1].newValue, "700 g");
assert.equal(reviewed.revisions[1].status, "accepted");
assert.equal(reviewed.revisions[0].status, "rejected", "Applying a shared answer must not resurrect deleted issues");
assert.equal(finalizationBlockers(generationAnalysis(reviewed)).length, 0);
