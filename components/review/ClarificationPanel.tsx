"use client";

import { useState } from "react";
import type { Clarification } from "../../lib/contracts";
import type { WorkspaceActions } from "../../lib/frontend";

export interface ClarificationPanelProps {
  clarifications: readonly Clarification[];
  actions: Pick<WorkspaceActions, "answerQuestion" | "applyAnswer" | "resolveQuestion" | "deferQuestion" | "selectRevision" | "analyze">;
  disabled?: boolean;
}
function Question({ question: q, actions, disabled }: { question: Clarification; actions: ClarificationPanelProps["actions"]; disabled?: boolean }) {
  const [answer, setAnswer] = useState(q.answer);
  return <article id={`review-${q.id}`} data-question-id={q.id} style={{ border: "1px solid #9ca3af", padding: 12, marginBottom: 8 }}>
    <h3>{q.id}: {q.question}</h3><p>{q.reason}</p>
    <p>{q.blocking ? "Blocking" : "Nonblocking"} · {q.status} · {q.resolution}</p>
    <p>Related revisions: {q.revisionIds.map(id => <button key={id} disabled={disabled} onClick={() => actions.selectRevision(id)}>{id}</button>)}</p>
    <p>Explicit targets: {q.targets.map(t => `${t.revisionId}.${t.field}`).join(", ") || "No local targets; review manually or reanalyze."}</p>
    <p>Recorded answer: {q.answer || "Unanswered"}</p>
    <label>Answer for {q.id}<br /><textarea aria-label={`Answer for ${q.id}`} value={answer} disabled={disabled} onChange={e => setAnswer(e.target.value)} rows={2} style={{ width: "100%" }} /></label>
    <p><button disabled={disabled || !answer.trim()} onClick={() => actions.answerQuestion(q.id, answer)}>Record answer</button>{" "}
      <button disabled={disabled || !q.answer.trim() || !q.targets.length || answer.trim() !== q.answer} onClick={() => actions.applyAnswer(q.id)}>Apply to explicit targets</button>{" "}
      <button disabled={disabled || !q.answer.trim() || answer.trim() !== q.answer} onClick={() => actions.resolveQuestion(q.id)}>Resolve after review</button>{" "}
      <button disabled={disabled} onClick={() => actions.deferQuestion(q.id)}>Defer question</button></p>
  </article>;
}
export function ClarificationPanel({ clarifications, actions, disabled }: ClarificationPanelProps) {
  return <section aria-label="Clarifications"><h2>Clarifications</h2>
    <p>Record an answer, apply only its explicit targets, inspect the instruction, then resolve. Affected revisions require fresh approval. Deferred blocking questions remain blockers.</p>
    {clarifications.map(q => <Question key={`${q.id}:${q.answer}`} question={q} actions={actions} disabled={disabled} />)}
    {!clarifications.length && <p>No clarification questions.</p>}
    <details><summary>Reanalyze with recorded answers</summary>
      <p>Successful reanalysis replaces proposals and resets decisions and location verification. Artwork, email and recorded answers are retained. Failure preserves the current review.</p>
      <button disabled={disabled} onClick={() => void actions.analyze()}>Reanalyze and reset decisions</button>
    </details>
  </section>;
}
