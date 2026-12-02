"use client";
import { useState } from "react";
import type { Clarification, Conflict } from "../../../lib/contracts";
import type { FrontendProps } from "../../../lib/frontend";
import { questionAnswerError } from "../../../lib/workspace";
import { Badge } from "../shared/UI";

export function QuestionCard({
  question: q,
  view,
  actions,
  onSelect,
}: FrontendProps & { question: Clarification; onSelect(id: string): void }) {
  const [answer, setAnswer] = useState(q.answer);
  const busy = view.isUploading || view.isAnalyzing || view.isExporting;
  const [error, setError] = useState("");
  const recorded = q.status === "answered" && !!q.answer.trim() && answer.trim() === q.answer;
  const affected = view.analysis?.revisions.filter(r => q.revisionIds.includes(r.id) || q.targets.some(t => t.revisionId === r.id)) ?? [];
  const applied = q.targets.every(target => affected.find(r => r.id === target.revisionId)?.[target.field] === q.answer);
  function submit() {
    const problem = questionAnswerError(q, answer);
    if (problem) { setError(problem); return; }
    setError("");
    actions.answerQuestion(q.id, answer);
    if (q.targets.length) actions.applyAnswer(q.id);
  }
  return (
    <article id={`review-${q.id}`} className="item aux">
      <div className="row between">
        <h3>{q.question}</h3>
        <Badge
          tone={q.resolution === "resolved" ? "good" : q.blocking ? "warn" : ""}
        >
          {q.resolution === "resolved"
            ? "Resolved"
            : q.blocking
              ? "Blocking"
              : "Nonblocking"}
        </Badge>
      </div>
      <p className="small">{q.reason}</p>
      <div className="row">
        {q.revisionIds.map((id) => (
          <button
            className="quiet"
            disabled={busy}
            key={id}
            onClick={() => onSelect(id)}
          >
            {view.analysis?.revisions.find(r => r.id === id)?.element || "Related revision"} <small>({id})</small>
          </button>
        ))}
      </div>
      <label className="stack small">
        Answer
        <textarea
          aria-label="Answer"
          rows={3}
          value={answer}
          disabled={busy}
          onChange={(e) => setAnswer(e.target.value)}
        />
      </label>
      {error && <p className="error small" role="alert">{error}</p>}
      <div className="row">
        <button className="primary" disabled={busy || !answer.trim() || (recorded && applied)} onClick={submit}>
          Submit answer
        </button>
        <button className="quiet" disabled={busy} onClick={() => { setError(""); actions.deferQuestion(q.id); }}>
          Answer later
        </button>
      </div>
      {q.status === "deferred" && <small>Answer later selected. This question remains unresolved.</small>}
      {recorded && <>
        <strong className="small">Review the affected instruction before confirming</strong>
        {affected.map(r => <div className="notice" key={r.id}>
          <strong>{r.element}</strong>
          <p className="small">Proposed value: {r.newValue ?? "Not supplied"}</p>
          <p className="small">{r.instruction || "Instruction required"}</p>
          <button className="quiet" disabled={busy} onClick={() => onSelect(r.id)}>Review instruction</button>
        </div>)}
        {!q.targets.length && <small>This answer needs manual review of the related instructions or reanalysis; no instruction was automatically changed.</small>}
        {!applied && <small>The instruction has changed since submission. Submit the answer again or edit the instruction before confirming.</small>}
        <button disabled={busy || !applied || q.resolution === "resolved"} onClick={() => actions.resolveQuestion(q.id)}>
          {q.resolution === "resolved" ? "Answer confirmed" : "Confirm answer & resolve"}
        </button>
        <small>Confirmation resolves this question. Affected revisions still need separate review and approval.</small>
      </>}

    </article>
  );
}
export function ConflictCard({
  conflict: c,
  view,
  actions,
  onSelect,
}: FrontendProps & { conflict: Conflict; onSelect(id: string): void }) {
  const [note, setNote] = useState(c.resolutionNote);
  const busy = view.isUploading || view.isAnalyzing || view.isExporting;
  return (
    <article id={`review-${c.id}`} className="item aux">
      <div className="row between">
        <h3>{c.description}</h3>
        <Badge tone={c.resolutionNote ? "good" : c.blocking ? "warn" : ""}>
          {c.resolutionNote
            ? "Resolved"
            : c.blocking
              ? "Blocking"
              : "Nonblocking"}
        </Badge>
      </div>
      <div className="row">
        {c.revisionIds.map((id) => (
          <button
            className="quiet"
            key={id}
            disabled={busy}
            onClick={() => onSelect(id)}
          >
            Related revision {id}
          </button>
        ))}
      </div>
      <label className="stack small">
        Resolution explanation
        <textarea
          aria-label="Resolution explanation"
          rows={3}
          value={note}
          disabled={busy}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      <button
        className="primary"
        disabled={busy || !note.trim() || note.trim() === c.resolutionNote}
        onClick={() => actions.resolveConflict(c.id, note)}
      >
        Resolve conflict
      </button>
      <small>Related revisions reopen for review after resolving.</small>
    </article>
  );
}
export function ProtectedPanel({ view, actions }: FrontendProps) {
  const busy = view.isUploading || view.isAnalyzing || view.isExporting;
  return (
    <>
      {view.analysis?.protectedElements.length ? (
        view.analysis.protectedElements.map((p) => (
          <article className="item aux" key={p.id} id={`review-${p.id}`}>
            <div className="row between">
              <h3>{p.element}</h3>
              <Badge
                tone={
                  p.status === "confirmed"
                    ? "good"
                    : p.status === "pending"
                      ? "warn"
                      : ""
                }
              >
                {p.status}
              </Badge>
            </div>
            <p className="small">
              Page {p.location.pageNumber ?? "unknown"} ·{" "}
              {p.location.description}
            </p>
            <p className="small">{p.reason}</p>
            <div className="row">
              <button
                disabled={busy || p.status === "confirmed"}
                onClick={() => actions.reviewProtection(p.id, "confirmed")}
              >
                Confirm protection
              </button>
              <button
                className="quiet"
                disabled={busy || p.status === "excluded"}
                onClick={() => actions.reviewProtection(p.id, "excluded")}
              >
                Exclude
              </button>
            </div>
          </article>
        ))
      ) : (
        <p className="empty">No suggested protections.</p>
      )}
    </>
  );
}
