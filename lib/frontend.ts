import type { ExportContent } from "./export/package-data";
import type { Analysis, AnalyzeRequest, AnalyzeResponse, ArtworkDocument, Blocker, RevisionEdit, ReviewSummary, Screen } from "./contracts";

export interface WorkspaceView {
  screen: Screen;
  artwork: ArtworkDocument | null;
  email: string;
  analysis: Analysis | null;
  selectedRevisionId: string | null;
  selectedPageNumber: number;
  showAnnotations: boolean;
  isUploading: boolean;
  isAnalyzing: boolean;
  isExporting: boolean;
  finalized: boolean;
  error: string | null;
  blockers: Blocker[];
  summary: ReviewSummary | null;
}

export interface WorkspaceActions {
  uploadArtwork(file: File, selectedPages?: number[]): Promise<void>;
  setEmail(value: string): void;
  analyze(): Promise<void>; // Also used for explicit reanalysis.
  selectRevision(id: string): void;
  selectPage(pageNumber: number): void;
  toggleAnnotations(): void;
  reviewIssue(id: string, decision: "approve" | "delete", comment: string, location?: { pageNumber: number; description: string }): void;
  acceptRevision(id: string, confirmDisplayedLocation?: boolean): void;
  commentRevision(id: string, comment: string): void;
  saveRevision(id: string, updates: RevisionEdit, approve?: boolean): void;
  rejectRevision(id: string, note: string): void;
  reopenRevision(id: string): void;
  verifyLocation(id: string, pageNumber: number, description?: string): void;
  flagLocation(id: string): void;
  answerQuestion(id: string, answer: string): void;
  applyAnswer(id: string): void;
  resolveQuestion(id: string): void;
  deferQuestion(id: string): void;
  resolveConflict(id: string, note: string): void;
  reviewProtection(id: string, status: "pending" | "confirmed" | "excluded", updates?: { element: string; reason: string }): void;
  confirmProtections(): void;
  finalize(): void;
  openPackage(): void;
  backToReview(): void;
  exportPackage(mode: "draft" | "approved", content?: ExportContent): Promise<void>;
  reset(): void;
}

export interface WorkspaceServices {
  processArtwork(file: File, selectedPages?: number[]): Promise<ArtworkDocument>;
  analyze(request: AnalyzeRequest): Promise<AnalyzeResponse>;
  exportPackage(input: { artwork: ArtworkDocument; analysis: Analysis; mode: "draft" | "approved"; content?: ExportContent }): Promise<void>;
}
export interface FrontendProps { view: WorkspaceView; actions: WorkspaceActions }
