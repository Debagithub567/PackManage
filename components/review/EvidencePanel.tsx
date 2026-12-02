"use client";

import type { Clarification, Revision } from "../../lib/contracts";
import { emailLines } from "../../lib/workspace";

export interface EvidencePanelProps { email: string; revision: Revision | null; clarifications: readonly Clarification[] }
export function EvidencePanel({ email, revision, clarifications }: EvidencePanelProps) {
  return <section aria-label="Evidence and sources">
    <h2>Evidence and sources</h2>
    {revision && <>
      <p>{revision.kind === "direct" ? "Explicit email instruction" : "Inferred downstream impact supported by the email"}</p>
      <p>Artwork evidence: {revision.evidence || "Not supplied"}</p>
      <ul>{revision.sources.map((source, index) => <li key={index}>
        <a href={`#source-${source.referenceId}`}>{source.referenceId} ({source.type})</a>: <q>{source.quote}</q>
      </li>)}</ul>
      {!!revision.reviewNote && <p>Human review: {revision.reviewNote}. Original source quotes remain unchanged.</p>}
    </>}
    <details open><summary>Original email</summary>
      {emailLines(email).map(line => <p key={line.id} id={`source-${line.id}`}><strong>{line.id}</strong>: {line.text}</p>)}
    </details>
    {clarifications.filter(q => q.answer.trim()).map(q => <p id={`source-${q.id}`} key={q.id}><strong>{q.id}</strong> — {q.question}<br />Answer: {q.answer}</p>)}
  </section>;
}
