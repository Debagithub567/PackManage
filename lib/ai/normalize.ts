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
  const missingElements = new Set<string>();
  const suppliedWeights = new Set<string>();
  const comparable = (value: string) => value.normalize("NFKC").toLowerCase().replace(/(\d)\s+(kg|mg|g|ml|l)\b/g, "$1$2");
  const revisions = proposal.revisions.map(({ artworkMatch, requestedCurrentValue, ...revision }) => {
    validateSources(revision.sources);
    if (revision.operation === "add") revision.currentValue = null;
    const originals = revision.sources.map(source => (source.type === "email" ? lines : answers).get(source.referenceId)!);
    // Only an explicitly named, source-supported old claim can contradict a match.
    // Numeric baseline discrepancies remain conflicts rather than missing elements.
    const namedClaimMismatch = /claim|tagline|callout|badge|slogan/i.test(revision.element)
      && requestedCurrentValue && originals.some(text => text.includes(requestedCurrentValue))
      && revision.currentValue && comparable(requestedCurrentValue) !== comparable(revision.currentValue)
      && !/\bweight\b/i.test(revision.element);
    if (artworkMatch !== "located" || namedClaimMismatch) {
      if (revision.operation !== "add") missingElements.add(revision.id);
      revision.currentValue = null;
      revision.location = { pageNumber: null, boundingBox: null,
        description: `Not located: ${requestedCurrentValue || revision.element}. Confirm the intended element and its artwork location.` };
      revision.evidence = "The requested element was not reliably located in the selected artwork; similar wording is not a confirmed match.";
    }
    // Recover only an unambiguous, explicitly stated net pack weight, never
    // nutrition numbers or general marketing copy. Preserve the source spelling.
    if (/\bweight\b|net quantity|pack size/i.test(revision.element) && !/nutrit|ingredient|allergen/i.test(revision.element) && revision.operation === "replace") {
      const weights = originals.flatMap(text => {
        if (/\b(?:or|versus|vs)\s+(?:to\s+)?\d+(?:[.,]\d+)?\s*(?:kg|mg|g)\b/i.test(text)) return [];
        return [...text.matchAll(/\bto\s+(\d+(?:[.,]\d+)?\s*(?:kg|mg|g))\b/gi)]
          .filter(match => /\b(?:pack|net\s+(?:weight|quantity)|weight)\b/i.test(text.slice(Math.max(0, match.index! - 80), match.index)))
          .map(match => match[1]);
      });
      if (new Set(weights.map(comparable)).size === 1) {
        revision.newValue = weights[0];
        suppliedWeights.add(revision.id);
        if (!revision.instruction.trim() || /obtain|await|authorized replacement|approved replacement/i.test(revision.instruction)) {
          revision.instruction = `Replace ${revision.element} with ${revision.newValue}.`;
        }
      }
    }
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
  const redundantQuestions = new Set(proposal.clarifications.filter(q =>
    q.targets.length > 0 && q.targets.every(t => t.field === "newValue" && suppliedWeights.has(t.revisionId))
    && q.revisionIds.every(id => suppliedWeights.has(id))
    && !/where|locat|conflict|discrepan|current|existing/i.test(q.question)
  ).map(q => q.id));
  const clarifications: Analysis["clarifications"] = proposal.clarifications.filter(q => !redundantQuestions.has(q.id)).map(question => {
    assertRevisions([...question.revisionIds, ...question.targets.map(t => t.revisionId)]);
    return { ...question, id: questionIds.get(question.id)!,
      revisionIds: [...new Set([...question.revisionIds, ...question.targets.map(t => t.revisionId)])],
      answer: "", status: "unanswered", resolution: "open" };
  });
  for (const revision of revisions) {
    revision.clarificationIds = revision.clarificationIds.filter(id => !redundantQuestions.has(id)).map(id => {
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
      return original && comparable(original).includes(comparable(revision.newValue!));
    });
    if (sensitive && revision.newValue && !supplied) {
      revision.newValue = null;
      revision.instruction = `Obtain the authorized replacement for ${revision.element} before making this change.`;
      proposal.warnings.push(`${revision.id}: unsupported replacement removed; approved information is required.`);
    }
    if (missingElements.has(revision.id)) {
      revision.instruction = `Confirm the exact requested element and its location before making this change: ${revision.operation} ${revision.element}${revision.newValue ? `; proposed replacement: ${revision.newValue}` : ""}. Do not change similar wording without confirmation.`;
    }
    if (missingElements.has(revision.id) && !clarifications.some(q => q.blocking && q.revisionIds.includes(revision.id)
      && /locat|where|which.*(?:element|claim)|not found/i.test(`${q.question} ${q.reason}`))) {
      let id = `Q-location-${revision.id}`;
      while (usedQuestionIds.has(id)) id += "-new";
      usedQuestionIds.add(id);
      clarifications.push({ id, question: `Where is ${revision.element}, or which exact artwork element did you intend?`,
        reason: "The requested element was not located. Similar wording must not be substituted without your confirmation.",
        revisionIds: [revision.id], targets: [], blocking: true,
        answer: "", status: "unanswered", resolution: "open" });
      revision.clarificationIds.push(id);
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
