import { boxSchema } from "./contracts.ts";
import type { Analysis, AnalyzeRequest, ArtworkPage, Blocker, Clarification, Revision, RevisionEdit, ReviewSummary } from "./contracts.ts";

export function questionAnswerError(question: Clarification, answer: string): string | null {
  if (!answer.trim()) return "Supply a clarification answer.";
  const specific = question.targets.length > 0 || /\b(what|which|where|replacement|exact|provide|supply)\b/i.test(question.question);
  const words = answer.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim().replace(/\s+/g, " ");
  if (specific && /^(?:(?:yes|yeah|yep|yup|ok|okay|sure|right)(?: i know| got it)?|i know|got it|noted|understood|do it|tbd|whatever)$/.test(words)) {
    return "Provide the specific replacement value, copy or details requested; an acknowledgement does not answer this question.";
  }
  if (specific && /^(?:not sure|unknown|no idea|i dont know|i do not know|later|pending)$/.test(words)) return "Provide the requested approved information before approving.";
  if (question.targets.some(t => t.field === "newValue") && /weight|nutrition|energy|capacity|volume/i.test(question.question) && !/\d(?:[.,]\d+)?\s*(?:kcal|kj|kg|mg|g|ml|l|%)/i.test(answer)) return "Provide the approved numerical value and unit.";
  return null;
}

export function emailLines(email: string) {
  return email.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
    .map((text, index) => ({ id: `L${index + 1}`, text }));
}

export function meaningfulLocation(description: string): boolean {
  const text = description.trim();
  return text.length >= 12 && !/not (?:located|found)|unknown|unlocated|unverified|confirm (?:the )?(?:intended|exact)|location (?:required|not supplied)|^flagged:|^(?:here|there|yes|ok|n\/?a)\b/i.test(text);
}

export function isApproved(revision: Revision) {
  return revision.status === "accepted" || revision.status === "edited";
}

export function revisionBlockers(analysis: Analysis, revision: Revision): Blocker[] {
  const messages: string[] = [];
  if (["replace", "add"].includes(revision.operation) && !revision.newValue?.trim()) messages.push("Supply the approved replacement value.");
  if (!revision.instruction.trim()) messages.push("Supply an actionable instruction.");
  const location = revision.location;
  const verifiedBox = location.boundingBox && boxSchema.safeParse(location.boundingBox).success;
  const verifiedDescription = location.status === "user_verified" && meaningfulLocation(location.description);
  if (!location.pageNumber || location.status === "unverified" || (!verifiedBox && !verifiedDescription)) {
    messages.push("Verify the artwork box or a page-specific location description.");
  }
  const linked = analysis.clarifications.filter(q => q.revisionIds.includes(revision.id) || revision.clarificationIds.includes(q.id));
  if (revision.clarificationIds.some(id => !analysis.clarifications.some(q => q.id === id))) messages.push("A linked clarification is missing.");
  if (linked.some(q => q.blocking && (q.resolution !== "resolved" || q.status !== "answered" || questionAnswerError(q, q.answer)))) messages.push("Resolve the blocking clarification.");
  if (analysis.conflicts.some(c => c.blocking && c.revisionIds.includes(revision.id) && !c.resolutionNote.trim())) messages.push("Resolve the blocking conflict.");
  return messages.map(message => ({ entityId: revision.id, message }));
}

export function finalizationBlockers(analysis: Analysis): Blocker[] {
  const blockers: Blocker[] = [];
  if (!analysis.revisions.some(isApproved)) blockers.push({ entityId: "workspace", message: "Approve at least one actionable issue before generating the designer brief." });
  for (const revision of analysis.revisions) {
    if (revision.status === "pending") blockers.push({ entityId: revision.id, message: "Review this proposed revision." });
    if (revision.status === "rejected" && !revision.reviewNote.trim()) blockers.push({ entityId: revision.id, message: "Explain the rejected instruction." });
    if (isApproved(revision)) blockers.push(...revisionBlockers(analysis, revision));
  }
  for (const q of analysis.clarifications) {
    if (!q.revisionIds.some(id => analysis.revisions.some(r => r.id === id && r.status !== "rejected"))) continue;
    if (q.blocking && (q.status !== "answered" || q.resolution !== "resolved" || questionAnswerError(q, q.answer))) blockers.push({ entityId: q.id, message: "Submit the requested details, review the affected instruction and confirm the answer. Answer later keeps this blocked." });
  }
  for (const c of analysis.conflicts) {
    if (!c.revisionIds.some(id => analysis.revisions.some(r => r.id === id && r.status !== "rejected"))) continue;
    if (c.blocking && !c.resolutionNote.trim()) blockers.push({ entityId: c.id, message: "Record a conflict resolution." });
  }
  return blockers;
}

export function reviewSummary(analysis: Analysis): ReviewSummary {
  return {
    direct: analysis.revisions.filter(r => r.kind === "direct").length,
    indirect: analysis.revisions.filter(r => r.kind === "indirect").length,
    conflicts: analysis.conflicts.filter(c => !c.resolutionNote.trim()).length,
    unresolvedQuestions: analysis.clarifications.filter(q => q.resolution !== "resolved").length,
    approved: analysis.revisions.filter(isApproved).length,
    pending: analysis.revisions.filter(r => r.status === "pending").length,
    rejected: analysis.revisions.filter(r => r.status === "rejected").length,
  };
}

function findRevision(analysis: Analysis, id: string) {
  const revision = analysis.revisions.find(r => r.id === id);
  if (!revision) throw new Error("Revision not found.");
  return revision;
}
function replaceRevision(analysis: Analysis, revision: Revision): Analysis {
  return { ...analysis, revisions: analysis.revisions.map(r => r.id === revision.id ? revision : r) };
}

export function editRevision(analysis: Analysis, id: string, updates: RevisionEdit, approve = false): Analysis {
  const revision = { ...findRevision(analysis, id), ...updates,
    reviewNote: updates.reviewNote.trim() || "Human edited instruction.", status: "pending" as Revision["status"] };
  if (approve) {
    const problems = revisionBlockers(analysis, revision);
    if (problems.length) throw new Error(problems.map(p => p.message).join(" "));
    revision.status = "edited";
  }
  return replaceRevision(analysis, revision);
}

export function decideRevision(analysis: Analysis, id: string, decision: "accept" | "reject" | "reopen", note = ""): Analysis {
  const revision = findRevision(analysis, id);
  if (decision === "accept") {
    const problems = revisionBlockers(analysis, revision);
    if (problems.length) throw new Error(problems.map(p => p.message).join(" "));
  }
  if (decision === "reject" && !note.trim()) throw new Error("Explain why this proposal is rejected.");
  return replaceRevision(analysis, { ...revision,
    status: decision === "accept" ? "accepted" : decision === "reject" ? "rejected" : "pending",
    reviewNote: decision === "reject" ? note.trim() : revision.reviewNote,
  });
}

export function verifyLocation(analysis: Analysis, id: string, pageNumber: number, description?: string): Analysis {
  const revision = findRevision(analysis, id);
  const location = { ...revision.location, pageNumber, description: description ?? revision.location.description,
    boundingBox: description === undefined ? revision.location.boundingBox : null };
  const adequate = description === undefined ? boxSchema.safeParse(location.boundingBox).success : meaningfulLocation(description);
  if (!Number.isInteger(pageNumber) || pageNumber < 1 || !adequate) {
    throw new Error("Supply a valid page and box or meaningful page-specific location description.");
  }
  return replaceRevision(analysis, { ...revision, status: "pending", location: { ...location, status: "user_verified" } });
}

export function updateQuestion(analysis: Analysis, id: string, action: "answer" | "apply" | "resolve" | "defer", answer = ""): Analysis {
  const question = analysis.clarifications.find(q => q.id === id);
  if (!question) throw new Error("Question not found.");
  const value = action === "answer" ? answer.trim() : question.answer.trim();
  const answerError = questionAnswerError(question, value);
  if (action !== "defer" && answerError) throw new Error(answerError);
  if (action === "apply" && !question.targets.length) throw new Error("This answer needs manual review or reanalysis.");
  for (const target of question.targets) findRevision(analysis, target.revisionId);
  if (action === "resolve" && question.targets.some(target => findRevision(analysis, target.revisionId)[target.field] !== value)) {
    throw new Error("Apply the recorded answer to its targets and review the effect before resolving.");
  }
  const affected = new Set([...question.revisionIds, ...question.targets.map(t => t.revisionId)]);
  return {
    ...analysis,
    clarifications: analysis.clarifications.map(q => q.id !== id ? q : {
      ...q, answer: value, status: action === "defer" ? "deferred" : "answered",
      resolution: action === "resolve" ? "resolved" : "open",
    }),
    revisions: analysis.revisions.map(revision => {
      if (!affected.has(revision.id)) return revision;
      let updated = { ...revision, status: revision.status === "rejected" ? "rejected" as const : "pending" as const };
      if (action === "answer" && value !== question.answer) {
        updated = { ...updated, sources: revision.sources.filter(s => !(s.type === "answer" && s.referenceId === id)) };
      }
      if (action === "apply") {
        for (const target of question.targets.filter(t => t.revisionId === revision.id)) updated = { ...updated, [target.field]: value };
        updated = { ...updated, sources: [...revision.sources.filter(s => !(s.type === "answer" && s.referenceId === id)),
          { type: "answer", referenceId: id, quote: value }] };
      }
      return updated;
    }),
  };
}

// Applying fresh AI results never carries over human approvals, even if an AI
// response happens to contain accepted/verified statuses.
export function initializeReview(analysis: Analysis, suppliedAnswers: AnalyzeRequest["answers"] = []): Analysis {
  return {
    ...analysis,
    revisions: analysis.revisions.map(r => ({ ...r, status: "pending", reviewNote: "", location: { ...r.location, status: "unverified" } })),
    clarifications: analysis.clarifications.map(q => {
      const answer = suppliedAnswers.find(a => a.id === q.id && a.question === q.question);
      return answer ? { ...q, answer: answer.answer, status: "answered", resolution: "open" }
        : { ...q, answer: "", status: "unanswered", resolution: "open" };
    }),
    conflicts: analysis.conflicts.map(c => ({ ...c, resolutionNote: "" })),
    protectedElements: analysis.protectedElements.map(p => ({ ...p, status: "pending" })),
  };
}

// One manager action, one immutable transaction. Failures never partially approve.
export function reviewIssue(analysis: Analysis, id: string, decision: "approve" | "delete", comment: string, pages: readonly Pick<ArtworkPage, "pageNumber">[], location?: { pageNumber: number; description: string }): Analysis {
  const original = findRevision(analysis, id);
  if (decision === "delete") return decideRevision(analysis, id, "reject", comment.trim() || "Deleted by brand manager.");
  let next = analysis;
  for (const question of analysis.clarifications.filter(q => (q.revisionIds.includes(id) || original.clarificationIds.includes(q.id)) && q.resolution !== "resolved" && q.blocking)) {
    const answer = question.answer.trim() || comment.trim() || (/where|locat/i.test(question.question) ? location?.description.trim() : "") || "";
    const error = questionAnswerError(question, answer);
    if (error) throw new Error(answer ? error : `Please answer: ${question.question}`);
    next = updateQuestion(next, question.id, "answer", answer);
    if (question.targets.length) next = updateQuestion(next, question.id, "apply");
    else {
      const r = findRevision(next, id);
      next = replaceRevision(next, { ...r, instruction: `${r.instruction} Manager clarification: ${answer}`,
        sources: [...r.sources, { type: "answer", referenceId: question.id, quote: answer }] });
    }
    next = updateQuestion(next, question.id, "resolve");
  }
  for (const conflict of next.conflicts.filter(c => c.revisionIds.includes(id) && c.blocking && !c.resolutionNote.trim())) {
    const error = questionAnswerError({ id: conflict.id, question: "Provide the specific conflict resolution", targets: [], revisionIds: [id], blocking: true, reason: conflict.description, answer: "", status: "unanswered", resolution: "open" }, comment);
    if (error) throw new Error("Explain the intended correction in the comment before approving.");
    next = { ...next, conflicts: next.conflicts.map(c => c.id === conflict.id ? { ...c, resolutionNote: comment.trim() } : c),
      revisions: next.revisions.map(r => conflict.revisionIds.includes(r.id) && r.status !== "rejected" ? { ...r, status: "pending" } : r) };
  }
  let revision = findRevision(next, id);
  if (location) {
    if (!pages.some(p => p.pageNumber === location.pageNumber)) throw new Error("Choose an uploaded artwork page.");
    next = verifyLocation(next, id, location.pageNumber, location.description);
  } else if (pages.some(p => p.pageNumber === revision.location.pageNumber) && boxSchema.safeParse(revision.location.boundingBox).success) {
    next = verifyLocation(next, id, revision.location.pageNumber!);
  } else if (!pages.some(p => p.pageNumber === revision.location.pageNumber) || revision.location.status !== "user_verified") {
    throw new Error("Location not found. Confirm where this change belongs.");
  }
  revision = findRevision(next, id);
  const instruction = /^(?:Obtain the authorized|Confirm the exact requested)/i.test(revision.instruction) && (revision.newValue || revision.operation === "remove")
    ? `${revision.operation === "remove" ? "Remove" : revision.operation === "add" ? "Add" : "Replace"} ${revision.element}${revision.newValue ? ` with ${revision.newValue}` : ""} at the confirmed location.` : revision.instruction;
  next = replaceRevision(next, { ...revision, instruction, reviewNote: comment.trim() });
  return decideRevision(next, id, "accept");
}

export const preservationInstruction = "Preserve all artwork elements not explicitly identified for modification in this brief.";
export function generationAnalysis(analysis: Analysis): Analysis {
  const approved = analysis.revisions.filter(isApproved);
  return { ...analysis, protectedElements: analysis.protectedElements.map(p => {
    if (p.status === "excluded") return p;
    const name = p.element.toLowerCase();
    const conflicts = approved.some(r => {
      const element = r.element.toLowerCase();
      if (name.length >= 4 && (element.includes(name) || name.includes(element))) return true;
      if (r.location.pageNumber !== p.location.pageNumber || !r.location.boundingBox || !p.location.boundingBox) return false;
      const [a,b,c,d] = r.location.boundingBox, [e,f,g,h] = p.location.boundingBox;
      const overlap = Math.max(0, Math.min(c,g)-Math.max(a,e))*Math.max(0, Math.min(d,h)-Math.max(b,f));
      return overlap / Math.min((c-a)*(d-b), (g-e)*(h-f)) > 0.5;
    });
    return { ...p, status: conflicts ? "excluded" : "confirmed" };
  }) };
}
