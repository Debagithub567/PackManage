import { analysisSchema, boxSchema } from "../contracts.ts";
import type { Analysis, AnalyzeRequest, SourceReference } from "../contracts.ts";
import { emailLines } from "../workspace.ts";
import { proposalSchema } from "./schema.ts";

export class InvalidAnalysisError extends Error {}

export function normalizeAnalysis(value: unknown, request: AnalyzeRequest): Analysis {
  const parsed = proposalSchema.safeParse(value);
  if (!parsed.success) throw new InvalidAnalysisError("AI output did not match the analysis schema.");
  const proposal = parsed.data;
  const lines = new Map(emailLines(request.email).map(line => [line.id, line.text]));
  const answers = new Map(request.answers.map(answer => [answer.id, answer.answer]));
  const pages = new Set(request.pages.map(page => page.pageNumber));
  const unique = (items: { id: string }[]) => {
    if (new Set(items.map(item => item.id)).size !== items.length) throw new InvalidAnalysisError("Duplicate analysis IDs.");
  };
  [proposal.revisions, proposal.clarifications, proposal.conflicts, proposal.protectedElements, proposal.dependencies].forEach(unique);
  const validateSources = (sources: SourceReference[]) => {
    if (!sources.length) throw new InvalidAnalysisError("A proposal is missing source evidence.");
    for (const source of sources) {
      const original = (source.type === "email" ? lines : answers).get(source.referenceId);
      if (!original || !original.includes(source.quote)) throw new InvalidAnalysisError("AI source reference or quotation is invalid.");
    }
  };
  const normalizeLocation = (location: { pageNumber: number | null; description: string; boundingBox: number[] | null }) => {
    if (location.pageNumber !== null && !pages.has(location.pageNumber)) throw new InvalidAnalysisError("AI referenced a page outside the selection.");
    const box = location.pageNumber !== null ? boxSchema.safeParse(location.boundingBox) : null;
    if (location.boundingBox && !box?.success) proposal.warnings.push("An invalid box was omitted; manual location verification is required.");
    return { ...location, boundingBox: box?.success ? box.data : null, status: "unverified" as const };
  };
  const revisions = proposal.revisions.map(revision => {
    validateSources(revision.sources);
    return { ...revision, location: normalizeLocation(revision.location), status: "pending" as const, reviewNote: "" };
  });
  const revisionIds = new Set(revisions.map(r => r.id));
  const assertRevisions = (ids: string[]) => {
    if (ids.some(id => !revisionIds.has(id))) throw new InvalidAnalysisError("AI linked an unknown revision.");
  };
  const usedQuestionIds = new Set(answers.keys());
  const questionIds = new Map<string, string>();
  for (const question of proposal.clarifications) {
    let id = question.id;
    while (usedQuestionIds.has(id)) id += "-new";
    usedQuestionIds.add(id); questionIds.set(question.id, id);
  }
  const clarifications: Analysis["clarifications"] = proposal.clarifications.map(question => {
    assertRevisions([...question.revisionIds, ...question.targets.map(t => t.revisionId)]);
    return { ...question, id: questionIds.get(question.id)!,
      revisionIds: [...new Set([...question.revisionIds, ...question.targets.map(t => t.revisionId)])],
      answer: "", status: "unanswered", resolution: "open" };
  });
  for (const revision of revisions) {
    revision.clarificationIds = revision.clarificationIds.map(id => {
      const mapped = questionIds.get(id);
      if (!mapped) throw new InvalidAnalysisError("AI linked an unknown clarification.");
      return mapped;
    });
    for (const q of clarifications) {
      if (revision.clarificationIds.includes(q.id) && !q.revisionIds.includes(revision.id)) q.revisionIds.push(revision.id);
      if (q.revisionIds.includes(revision.id) && !revision.clarificationIds.includes(q.id)) revision.clarificationIds.push(q.id);
    }
    // Enforce supplied replacement copy for sensitive declarations and claims.
    // This validates values, not a sample-specific change-detection rule engine.
    const sensitive = /nutrit|ingredient|allergen|barcode|regulat|legal|marketing|claim|tagline|callout|badge|slogan/i.test(revision.element);
    const supplied = revision.newValue && revision.sources.some(source => {
      const original = (source.type === "email" ? lines : answers).get(source.referenceId);
      return original?.toLocaleLowerCase().includes(revision.newValue!.toLocaleLowerCase());
    });
    if (sensitive && revision.newValue && !supplied) {
      revision.newValue = null;
      revision.instruction = `Obtain the authorized replacement for ${revision.element} before making this change.`;
      proposal.warnings.push(`${revision.id}: unsupported replacement removed; approved information is required.`);
    }
    if (["replace", "add"].includes(revision.operation) && !revision.newValue?.trim() &&
        !clarifications.some(q => q.blocking && q.revisionIds.includes(revision.id))) {
      let id = `Q-${revision.id}`;
      while (usedQuestionIds.has(id)) id += "-new";
      usedQuestionIds.add(id);
      clarifications.push({ id, question: `What is the approved replacement for ${revision.element}?`,
        reason: "The request does not supply a complete authorized replacement.", revisionIds: [revision.id],
        targets: [{ revisionId: revision.id, field: "newValue" }], blocking: true,
        answer: "", status: "unanswered", resolution: "open" });
      revision.clarificationIds.push(id);
    }
  }
  // For this MVP every detected contradiction needs an explicit human resolution.
  const conflicts = proposal.conflicts.map(conflict => { assertRevisions(conflict.revisionIds); return { ...conflict, blocking: true, resolutionNote: "" }; });
  const dependencies = proposal.dependencies.map(dependency => {
    assertRevisions(dependency.revisionIds); validateSources(dependency.sources); return dependency;
  });
  // Keep supplied answer evidence inspectable in the current workspace, without
  // trusting AI-generated answer or approval statuses.
  for (const answer of request.answers) {
    clarifications.push({ id: answer.id, question: answer.question, reason: "Previously supplied product information.",
      revisionIds: revisions.filter(r => r.sources.some(s => s.type === "answer" && s.referenceId === answer.id)).map(r => r.id),
      targets: [], blocking: false, answer: answer.answer, status: "answered", resolution: "resolved" });
  }
  unique(clarifications);
  if (request.pages.length < request.totalPages) proposal.warnings.push(`Only pages ${request.pages.map(p => p.pageNumber).join(", ")} of ${request.totalPages} were analyzed. Other pages have not been reviewed.`);
  const result = analysisSchema.safeParse({ ...proposal, revisions, clarifications, conflicts, dependencies,
    protectedElements: proposal.protectedElements.map(p => ({ ...p, location: normalizeLocation(p.location), status: "pending" })),
    warnings: [...new Set(proposal.warnings)],
  });
  if (!result.success) throw new InvalidAnalysisError("Normalized AI response is invalid.");
  return result.data;
}
