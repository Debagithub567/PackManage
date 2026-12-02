"use client";

import type { ReviewSummary as ReviewSummaryData } from "../../lib/contracts";
export interface ReviewSummaryProps { summary: ReviewSummaryData | null }
export function ReviewSummary({ summary }: ReviewSummaryProps) {
  if (!summary) return null;
  const labels: Record<keyof ReviewSummaryData, string> = { direct: "Direct changes", indirect: "Indirect changes", pending: "Pending revisions",
    approved: "Approved revisions", rejected: "Rejected revisions", unresolvedQuestions: "Unresolved questions", conflicts: "Unresolved conflicts" };
  return <section aria-label="Review summary"><h2>Review summary</h2><dl style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
    {(Object.keys(labels) as (keyof ReviewSummaryData)[]).map(key => <div key={key}><dt>{labels[key]}</dt><dd data-summary={key}>{summary[key]}</dd></div>)}
  </dl></section>;
}
