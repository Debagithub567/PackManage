"use client";
import { useEffect, useRef, useState } from "react";
import { boxSchema } from "../../../lib/contracts";
import type { Revision } from "../../../lib/contracts";
import type { FrontendProps } from "../../../lib/frontend";
import { isApproved, revisionBlockers } from "../../../lib/workspace";
import { LocationReview } from "../../../components/artwork/LocationReview";
import { QuestionCard, ConflictCard } from "./ReviewPanels";
import { Badge, Dialog } from "../shared/UI";

interface Props extends FrontendProps {
  revision: Revision;
  number: number;
  selected: boolean;
  onSelect(): void;
}
export function RevisionCard({
  revision: r,
  number,
  selected,
  onSelect,
  view,
  actions,
}: Props) {
  const ref = useRef<HTMLElement>(null);
  const [comment, setComment] = useState(r.reviewNote);
  useEffect(() => setComment(r.reviewNote), [r.reviewNote]);
  const [dialog, setDialog] = useState<"edit" | "reject" | null>(null);
  const busy = view.isUploading || view.isAnalyzing || view.isExporting;
  const problems = view.analysis ? revisionBlockers(view.analysis, { ...r, reviewNote: comment.trim() }) : [];
  const canConfirmBox = !!view.artwork?.pages.some(p => p.pageNumber === r.location.pageNumber)
    && boxSchema.safeParse(r.location.boundingBox).success;
  const approvalProblems = canConfirmBox ? problems.filter(p => !p.message.startsWith("Verify the artwork")) : problems;
  useEffect(() => {
    if (selected)
      ref.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selected]);
  return (
    <article
      ref={ref}
      id={`review-${r.id}`}
      className={`item ${selected ? "active" : ""}`}
    >
      <button
        className="revision-head"
        aria-expanded={selected}
        disabled={busy}
        onClick={onSelect}
      >
        <span className="num">{String(number).padStart(2, "0")}</span>
        <strong>{r.element}</strong>
        <Badge
          tone={
            isApproved(r) ? "good" : r.status === "rejected" ? "error" : "warn"
          }
        >
          {isApproved(r)
            ? "Approved"
            : r.status === "pending"
              ? "Pending"
              : "Removed"}
        </Badge>
      </button>
      {selected && (
        <div className="detail">
          <div className="row">
            <Badge>{r.kind}</Badge>
            <Badge tone={r.location.status === "unverified" ? "warn" : "good"}>
              {r.location.status === "unverified"
                ? "Location unverified"
                : "Location verified"}
            </Badge>
          </div>
          <div className="values">
            <div>
              <small>Current</small>
              {r.currentValue ?? "Unknown"}
            </div>
            <div>
              <small>Proposed</small>
              {r.operation === "remove"
                ? "Remove without replacement"
                : r.newValue || "Awaiting approved information"}
            </div>
          </div>
          <div>
            <strong>Instruction</strong>
            <p>{r.instruction || "Instruction required"}</p>
          </div>
          <div>
            <strong>Why this changes</strong>
            <p>{r.reason}</p>
          </div>
          <div>
            <strong>Location</strong>
            <p>
              Page {r.location.pageNumber ?? "unknown"} ·{" "}
              {r.location.description || "Location required"}
            </p>
          </div>
          <div className="evidence">
            <small>Source evidence</small>
            {r.sources.map((source, i) => (
              <div key={i}>
                <a
                  onClick={() => {
                    const panel =
                      document.querySelector<HTMLDetailsElement>(
                        ".source-panel",
                      );
                    if (panel) panel.open = true;
                  }}
                  href={`#source-${source.referenceId}`}
                >
                  {source.referenceId}
                </a>{" "}
                · “{source.quote}”
              </div>
            ))}
            {!r.sources.length && <p>No source supplied.</p>}
            <p className="small">{r.evidence}</p>
          </div>
          {r.status !== "rejected" && <label className="stack small">
            Brand manager comment
            <textarea aria-label="Brand manager comment" rows={2} value={comment} disabled={busy} onChange={e => setComment(e.target.value)} />
          </label>}
          {r.reviewNote && <p className="small">{r.status === "rejected" ? "Removal note" : "Saved manager comment"} · {r.reviewNote}</p>}
          {view.analysis?.clarifications.filter(q => q.revisionIds.includes(r.id) || r.clarificationIds.includes(q.id)).map(q =>
            <QuestionCard key={`${q.id}:${q.answer}`} question={q} view={view} actions={actions} onSelect={actions.selectRevision} />)}
          {view.analysis?.conflicts.filter(c => c.revisionIds.includes(r.id)).map(c =>
            <ConflictCard key={`${c.id}:${c.resolutionNote}`} conflict={c} view={view} actions={actions} onSelect={actions.selectRevision} />)}
          <details className="location-review">
            <summary>Confirm or flag location</summary>
            {view.artwork && (
              <LocationReview
                revision={r}
                pages={view.artwork.pages}
                onVerify={actions.verifyLocation}
                onFlag={actions.flagLocation}
                disabled={busy}
              />
            )}
          </details>
          {approvalProblems.length > 0 && r.status === "pending" && (
            <ul className="blockers">
              {approvalProblems.map((p, i) => (
                <li key={i}>{p.message}</li>
              ))}
            </ul>
          )}
          <div className="row">
            {r.status !== "rejected" && <button disabled={busy || comment.trim() === r.reviewNote} onClick={() => actions.commentRevision(r.id, comment)}>
              {r.reviewNote ? "Update comment" : "Add comment"}
            </button>}
            {r.status === "pending" ? (
              <button
                className="primary"
                disabled={busy || approvalProblems.length > 0}
                onClick={() => {
                  if (comment.trim() !== r.reviewNote) actions.commentRevision(r.id, comment);
                  actions.acceptRevision(r.id, canConfirmBox);
                }}
              >
                Approve
              </button>
            ) : (
              <button
                className="primary"
                disabled={busy}
                onClick={() => actions.reopenRevision(r.id)}
              >
                Reopen
              </button>
            )}
            {r.status !== "rejected" && (
              <button
                className="quiet"
                disabled={busy}
                onClick={() => actions.rejectRevision(r.id, comment.trim() || "Removed by brand manager.")}
              >
                Remove
              </button>
            )}
          </div>
          {r.status === "pending" && <small>{canConfirmBox ? "Approve confirms this instruction and its displayed artwork location." : "Verify a meaningful page-specific location before approving."}</small>}
          <details>
            <summary>Edit instruction and secondary details</summary>
            <button disabled={busy} onClick={() => setDialog("edit")}>Edit instruction</button>
          </details>
        </div>
      )}
      {dialog && (
        <RevisionDialog
          key={JSON.stringify([
            r.id,
            r.newValue,
            r.instruction,
            r.reviewNote,
            r.operation,
          ])}
          {...{ view, actions }}
          revision={r}
          mode={dialog}
          onClose={() => setDialog(null)}
        />
      )}
    </article>
  );
}
function RevisionDialog({
  revision: r,
  mode,
  onClose,
  view,
  actions,
}: FrontendProps & {
  revision: Revision;
  mode: "edit" | "reject";
  onClose(): void;
}) {
  const [value, setValue] = useState(r.newValue ?? "");
  const [instruction, setInstruction] = useState(r.instruction);
  const [operation, setOperation] = useState(r.operation);
  const [note, setNote] = useState(mode === "reject" ? "" : r.reviewNote);
  const busy = view.isUploading || view.isAnalyzing || view.isExporting;
  const updates = {
    newValue: value || null,
    instruction,
    operation,
    reviewNote: note,
  };
  const problems = view.analysis
    ? revisionBlockers(view.analysis, {
        ...r,
        ...updates,
        reviewNote: note || "Human edited instruction.",
      })
    : [];
  return (
    <Dialog
      title={`${mode === "edit" ? "Edit" : "Reject"} revision ${r.id}`}
      onClose={onClose}
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (mode === "reject") {
            actions.rejectRevision(r.id, note);
          } else actions.saveRevision(r.id, updates);
          onClose();
        }}
      >
        {mode === "edit" && (
          <>
            <label className="stack">
              Operation
              <select
                value={operation}
                disabled={busy}
                onChange={(e) =>
                  setOperation(e.target.value as Revision["operation"])
                }
              >
                {["replace", "add", "remove", "review"].map((op) => (
                  <option key={op}>{op}</option>
                ))}
              </select>
            </label>
            <label className="stack">
              Proposed value
              <textarea
                aria-label="Proposed value"
                value={value}
                rows={2}
                disabled={busy}
                onChange={(e) => setValue(e.target.value)}
              />
            </label>
            <label className="stack">
              Instruction
              <textarea
                aria-label="Instruction"
                value={instruction}
                rows={3}
                disabled={busy}
                onChange={(e) => setInstruction(e.target.value)}
              />
            </label>
          </>
        )}
        <label className="stack">
          {mode === "reject" ? "Rejection reason" : "Review note"}
          <textarea
            aria-label={mode === "reject" ? "Rejection reason" : "Review note"}
            value={note}
            rows={2}
            disabled={busy}
            required={mode === "reject"}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        {mode === "edit" && problems.length > 0 && (
          <ul className="blockers">
            {problems.map((p, i) => (
              <li key={i}>{p.message}</li>
            ))}
          </ul>
        )}
        <div className="row">
          <button type="button" className="quiet" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || (mode === "reject" && !note.trim())}
          >
            {mode === "reject" ? "Reject revision" : "Save draft"}
          </button>
          {mode === "edit" && (
            <button
              type="button"
              className="primary"
              disabled={busy || problems.length > 0}
              onClick={() => {
                actions.saveRevision(r.id, updates, true);
                onClose();
              }}
            >
              Save and approve
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
