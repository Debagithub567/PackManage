"use client";

import { useRef, useState } from "react";
import { analysisSchema, analyzeRequestSchema, analyzeResponseSchema } from "../lib/contracts";
import type { Analysis } from "../lib/contracts";
import type { FrontendProps, WorkspaceActions, WorkspaceServices, WorkspaceView } from "../lib/frontend";
import { decideRevision, editRevision, generationAnalysis, reviewIssue, finalizationBlockers, initializeReview, reviewSummary, updateQuestion, verifyLocation } from "../lib/workspace";

type State = Omit<WorkspaceView, "summary" | "blockers">;
const emptyState = (): State => ({
  screen: "create", artwork: null, email: "", analysis: null,
  selectedRevisionId: null, selectedPageNumber: 1, showAnnotations: true,
  isUploading: false, isAnalyzing: false, isExporting: false,
  finalized: false, error: null,
});
const message = (error: unknown) => error instanceof Error ? error.message : "The operation failed. Please retry.";

export function useWorkspace(services: WorkspaceServices): FrontendProps {
  const [state, setState] = useState<State>(emptyState);
  // Ignore late upload/analysis results after inputs change. No version history.
  const pendingInput = useRef(0);
  const exportInFlight = useRef(false);
  function changeAnalysis(update: (analysis: Analysis) => Analysis) {
    setState(current => {
      if (!current.analysis) return { ...current, error: "Analyze artwork first." };
      try {
        return { ...current, analysis: update(current.analysis), finalized: false, error: null };
      } catch (error) { return { ...current, error: message(error) }; }
    });
  }
  const actions: WorkspaceActions = {
    async uploadArtwork(file, selectedPages) {
      const ticket = ++pendingInput.current;
      setState(current => ({ ...current, isUploading: true, isAnalyzing: false, error: null }));
      try {
        const artwork = await services.processArtwork(file, selectedPages);
        if (!artwork.pages.length) throw new Error("Select at least one artwork page.");
        if (ticket === pendingInput.current) setState(current => ({ ...current, artwork, analysis: null, finalized: false,
          screen: "create", selectedRevisionId: null, selectedPageNumber: artwork.pages[0].pageNumber, isUploading: false }));
      } catch (error) {
        if (ticket === pendingInput.current) setState(current => ({ ...current, isUploading: false, error: message(error) }));
      }
    },
    setEmail(email) {
      ++pendingInput.current;
      setState(current => ({ ...current, email, analysis: null, finalized: false, screen: "create",
        selectedRevisionId: null, isAnalyzing: false, isUploading: false, error: null }));
    },
    async analyze() {
      const ticket = ++pendingInput.current;
      setState(current => ({ ...current, isAnalyzing: true, error: null }));
      try {
        if (!state.artwork) throw new Error("Upload artwork first.");
        const request = analyzeRequestSchema.parse({
          email: state.email, totalPages: state.artwork.totalPages,
          pages: state.artwork.pages.map(({ previewUrl: _preview, ...page }) => page),
          answers: state.analysis?.clarifications.filter(q => q.answer.trim())
            .map(q => ({ id: q.id, questionId: q.id, question: q.question, answer: q.answer })) ?? [],
        });
        if (new TextEncoder().encode(JSON.stringify(request)).length > 4_000_000) throw new Error("Analysis request exceeds 4 MB. Select fewer or smaller pages.");
        const response = analyzeResponseSchema.parse(await services.analyze(request));
        if (!response.success) throw new Error(response.error.message);
        const analysis = initializeReview(analysisSchema.parse(response.analysis), request.answers);
        if (ticket === pendingInput.current) setState(current => ({ ...current, analysis, screen: "review",
          isAnalyzing: false, finalized: false, showAnnotations: true, selectedRevisionId: analysis.revisions[0]?.id ?? null,
          selectedPageNumber: analysis.revisions[0]?.location.pageNumber && current.artwork?.pages.some(p => p.pageNumber === analysis.revisions[0].location.pageNumber) ? analysis.revisions[0].location.pageNumber : current.selectedPageNumber }));
      } catch (error) {
        if (ticket === pendingInput.current) setState(current => ({ ...current, isAnalyzing: false, error: message(error) }));
      }
    },
    selectRevision(id) {
      setState(current => {
        const revision = current.analysis?.revisions.find(r => r.id === id);
        const availablePage = current.artwork?.pages.some(p => p.pageNumber === revision?.location.pageNumber);
        return revision ? { ...current, error: null, selectedRevisionId: id, selectedPageNumber: availablePage ? revision.location.pageNumber! : current.selectedPageNumber } : current;
      });
    },
    selectPage(pageNumber) {
      setState(current => current.artwork?.pages.some(p => p.pageNumber === pageNumber) ? { ...current, selectedPageNumber: pageNumber } : current);
    },
    toggleAnnotations() { setState(current => ({ ...current, showAnnotations: !current.showAnnotations })); },
    reviewIssue(id, decision, comment, location) {
      setState(current => {
        if (!current.analysis || !current.artwork || current.isAnalyzing || current.isExporting) return current;
        try {
          const analysis = reviewIssue(current.analysis, id, decision, comment, current.artwork.pages, location);
          const index = analysis.revisions.findIndex(r => r.id === id);
          const following = [...analysis.revisions.slice(index + 1), ...analysis.revisions.slice(0, index)].find(r => r.status === "pending");
          const selected = following ?? analysis.revisions[index];
          const pageNumber = current.artwork.pages.some(p => p.pageNumber === selected.location.pageNumber) ? selected.location.pageNumber! : current.selectedPageNumber;
          return { ...current, analysis, selectedRevisionId: selected.id, selectedPageNumber: pageNumber, showAnnotations: true, finalized: false, error: null };
        } catch (error) { return { ...current, error: message(error) }; }
      });
    },
    acceptRevision(id, confirmDisplayedLocation = false) {
      changeAnalysis(analysis => {
        const revision = analysis.revisions.find(r => r.id === id);
        if (confirmDisplayedLocation && revision?.location.status === "unverified") {
          if (!state.artwork?.pages.some(p => p.pageNumber === revision.location.pageNumber)) throw new Error("Verify the location on a selected page first.");
          analysis = verifyLocation(analysis, id, revision.location.pageNumber!);
        }
        return decideRevision(analysis, id, "accept");
      });
    },
    commentRevision(id, comment) {
      changeAnalysis(analysis => {
        const revision = analysis.revisions.find(r => r.id === id);
        if (!revision) throw new Error("Issue not found.");
        const edited = editRevision(analysis, id, { ...revision, reviewNote: comment });
        return { ...edited, revisions: edited.revisions.map(r => r.id === id ? { ...r, reviewNote: comment.trim() } : r) };
      });
    },
    saveRevision(id, updates, approve = false) { changeAnalysis(analysis => editRevision(analysis, id, updates, approve)); },
    rejectRevision(id, note) { changeAnalysis(analysis => decideRevision(analysis, id, "reject", note)); },
    reopenRevision(id) { changeAnalysis(analysis => decideRevision(analysis, id, "reopen")); },
    verifyLocation(id, pageNumber, description) {
      changeAnalysis(analysis => {
        if (!state.artwork?.pages.some(p => p.pageNumber === pageNumber)) throw new Error("Select a page included in the analysis.");
        return verifyLocation(analysis, id, pageNumber, description);
      });
    },
    flagLocation(id) {
      changeAnalysis(analysis => ({ ...analysis, revisions: analysis.revisions.map(r => r.id === id ? {
        ...r, status: "pending", location: { ...r.location, boundingBox: null, status: "unverified", description: `Flagged: ${r.location.description}` },
      } : r) }));
    },
    answerQuestion(id, answer) { changeAnalysis(analysis => updateQuestion(analysis, id, "answer", answer)); },
    applyAnswer(id) { changeAnalysis(analysis => updateQuestion(analysis, id, "apply")); },
    resolveQuestion(id) { changeAnalysis(analysis => updateQuestion(analysis, id, "resolve")); },
    deferQuestion(id) { changeAnalysis(analysis => updateQuestion(analysis, id, "defer")); },
    resolveConflict(id, note) {
      changeAnalysis(analysis => {
        const conflict = analysis.conflicts.find(c => c.id === id);
        if (!conflict || !note.trim()) throw new Error("Record a conflict resolution.");
        return { ...analysis,
          conflicts: analysis.conflicts.map(c => c.id === id ? { ...c, resolutionNote: note.trim() } : c),
          revisions: analysis.revisions.map(r => conflict.revisionIds.includes(r.id) ? { ...r, status: "pending" } : r),
        };
      });
    },
    reviewProtection(id, status, updates) {
      changeAnalysis(analysis => {
        if (updates && !updates.element.trim()) throw new Error("Provide a protected element name.");
        return { ...analysis, protectedElements: analysis.protectedElements.map(p => p.id === id ? { ...p, ...updates, status } : p) };
      });
    },
    confirmProtections() {
      changeAnalysis(analysis => ({ ...analysis, protectedElements: analysis.protectedElements.map(p => p.status === "pending" ? { ...p, status: "confirmed" } : p) }));
    },
    finalize() {
      setState(current => {
        const analysis = current.analysis ? generationAnalysis(current.analysis) : null;
        const problems = analysis ? finalizationBlockers(analysis) : [{ message: "Analyze artwork first." }];
        if (current.isAnalyzing || current.isUploading) return { ...current, error: "Wait for processing to finish." };
        return problems.length ? { ...current, finalized: false, error: problems.map(p => p.message).join(" ") }
          : { ...current, analysis, finalized: true, screen: "package", showAnnotations: true, error: null };
      });
    },
    openPackage() { setState(current => current.analysis ? { ...current, screen: "package" } : current); },
    backToReview() { setState(current => current.analysis ? { ...current, screen: "review" } : current); },
    async exportPackage(mode, content = "complete") {
      if (exportInFlight.current) return;
      if (state.isAnalyzing || state.isUploading) { setState(current => ({ ...current, error: "Wait for processing to finish before exporting." })); return; }
      exportInFlight.current = true;
      setState(current => ({ ...current, isExporting: true, error: null }));
      try {
        if (!state.artwork || !state.analysis) throw new Error("Analyze artwork before exporting.");
        if (mode === "approved" && (!state.finalized || finalizationBlockers(state.analysis).length)) throw new Error("Resolve blockers and explicitly finalize before approved export.");
        await services.exportPackage({ artwork: state.artwork, analysis: state.analysis, mode, content });
        setState(current => ({ ...current, isExporting: false }));
      } catch (error) { setState(current => ({ ...current, isExporting: false, error: message(error) })); }
      finally { exportInFlight.current = false; }
    },
    reset() { ++pendingInput.current; setState(emptyState()); },
  };
  return { view: { ...state, blockers: state.analysis ? finalizationBlockers(state.analysis) : [], summary: state.analysis ? reviewSummary(state.analysis) : null }, actions };
}
