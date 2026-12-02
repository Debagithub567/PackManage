"use client";
import { useEffect, useRef, useState } from "react";
import type { Revision } from "../../../lib/contracts";
import type { FrontendProps } from "../../../lib/frontend";
import { isApproved, revisionBlockers } from "../../../lib/workspace";
import { LocationReview } from "../../../components/artwork/LocationReview";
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
  const [dialog, setDialog] = useState<"edit" | "reject" | null>(null);
  const busy = view.isUploading || view.isAnalyzing || view.isExporting;
  const problems = view.analysis ? revisionBlockers(view.analysis, r) : [];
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
              : "Rejected"}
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
          {r.reviewNote && (
            <p className={r.status === "rejected" ? "error" : "muted"}>
              Review note · {r.reviewNote}
            </p>
          )}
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
          {problems.length > 0 && r.status === "pending" && (
            <ul className="blockers">
              {problems.map((p, i) => (
                <li key={i}>{p.message}</li>
              ))}
            </ul>
          )}
          <div className="row">
            {r.status === "pending" ? (
              <button
                className="primary"
                disabled={busy || problems.length > 0}
                onClick={() => actions.acceptRevision(r.id)}
              >
                Accept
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
            <button disabled={busy} onClick={() => setDialog("edit")}>
              Edit
            </button>
            {r.status !== "rejected" && (
              <button
                className="quiet"
                disabled={busy}
                onClick={() => setDialog("reject")}
              >
                Reject
              </button>
            )}
          </div>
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
