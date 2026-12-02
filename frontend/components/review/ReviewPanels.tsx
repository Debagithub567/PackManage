"use client";
import { useState } from "react";
import type { Clarification, Conflict } from "../../../lib/contracts";
import type { FrontendProps } from "../../../lib/frontend";
import { Badge } from "../shared/UI";

export function QuestionCard({
  question: q,
  view,
  actions,
  onSelect,
}: FrontendProps & { question: Clarification; onSelect(id: string): void }) {
  const [answer, setAnswer] = useState(q.answer);
  const busy = view.isUploading || view.isAnalyzing || view.isExporting;
  const recorded = q.answer.trim() && answer.trim() === q.answer;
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
            Related revision {id}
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
      <small>
        Recorded answer · {q.answer || "Unanswered"} · {q.status}
      </small>
      <div className="row">
        <button
          disabled={busy || !answer.trim() || answer.trim() === q.answer}
          onClick={() => actions.answerQuestion(q.id, answer)}
        >
          Record answer
        </button>
        <button
          className="primary"
          disabled={busy || !recorded || !q.targets.length}
          onClick={() => actions.applyAnswer(q.id)}
        >
          Apply answer
        </button>
        <button
          disabled={busy || !recorded || q.resolution === "resolved"}
          onClick={() => actions.resolveQuestion(q.id)}
        >
          Resolve question
        </button>
        <button
          className="quiet"
          disabled={busy}
          onClick={() => actions.deferQuestion(q.id)}
        >
          Defer
        </button>
      </div>
      <small>
        {q.targets.length
          ? "Record the answer, apply it, inspect the affected instruction, then resolve. Approve affected revisions separately."
          : "Review the answer manually or reanalyze with the recorded answer."}
      </small>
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
