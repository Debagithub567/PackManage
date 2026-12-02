"use client";
import { useState } from "react";
import type { FrontendProps } from "../../../lib/frontend";
import { numberRevisions } from "../../../lib/artwork/annotations";
import { isApproved } from "../../../lib/workspace";
import { EvidencePanel } from "../../../components/review/EvidencePanel";
import { ArtworkCanvas } from "../shared/ArtworkCanvas";
import { Badge } from "../shared/UI";
import { RevisionCard } from "./RevisionCard";
import { ConflictCard, ProtectedPanel, QuestionCard } from "./ReviewPanels";

const tabs = ["Revisions", "Questions", "Conflicts", "Protected"] as const;
export function ReviewWorkspace({
  view,
  actions,
  onInputs,
}: FrontendProps & { onInputs(): void }) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Revisions");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const busy = view.isUploading || view.isAnalyzing || view.isExporting;
  const analysis = view.analysis;
  if (!analysis || !view.artwork) return null;
  const numbers = numberRevisions(analysis.revisions);
  const summary = view.summary;
  const selected =
    analysis.revisions.find((r) => r.id === view.selectedRevisionId) ?? null;
  function select(id: string) {
    setTab("Revisions");
    setFilter("All");
    setSearch("");
    actions.selectRevision(id);
  }
  function focusBlocker(id: string) {
    if (analysis?.revisions.some((r) => r.id === id)) select(id);
    else
      setTab(
        analysis?.clarifications.some((q) => q.id === id)
          ? "Questions"
          : analysis?.conflicts.some((c) => c.id === id)
            ? "Conflicts"
            : "Protected",
      );
    requestAnimationFrame(() =>
      document
        .getElementById(`review-${id}`)
        ?.scrollIntoView({ block: "nearest" }),
    );
  }
  const visible = analysis.revisions.filter(
    (r) =>
      (filter === "All" ||
        r.kind === filter.toLowerCase() ||
        r.status === filter.toLowerCase() ||
        (filter === "Approved" && isApproved(r))) &&
      [r.id, r.element, r.currentValue, r.newValue, r.location.description]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const counts = [
    ["Direct", summary?.direct],
    ["Indirect", summary?.indirect],
    ["Questions", summary?.unresolvedQuestions],
    ["Conflicts", summary?.conflicts],
    ["Approved", summary?.approved],
    ["Pending", summary?.pending],
    ["Rejected", summary?.rejected],
  ];
  return (
    <div className="shell">
      <div className="heading row between">
        <div>
          <div className="eyebrow">Artwork review</div>
          <h1>{analysis.productName || "Artwork revision"}</h1>
          <p className="small">{view.artwork.fileName}</p>
        </div>
        <div className="row">
          <Badge tone={view.finalized ? "good" : ""}>
            {view.finalized ? "Approved" : "Draft"}
          </Badge>
          <button className="quiet" disabled={busy} onClick={onInputs}>
            Back to inputs
          </button>
        </div>
      </div>
      <section className="summary" aria-label="Review summary">
        {counts.map(([name, value]) => (
          <span key={name}>
            <b>{value ?? 0}</b> {name}
          </span>
        ))}
      </section>
      <div className="review-grid">
        <ArtworkCanvas
          view={view}
          actions={{ ...actions, selectRevision: select }}
        />
        <section className="inspector panel" aria-label="Revision inspector">
          <div className="panel-head">
            <strong>Revision inspector</strong>
          </div>
          <div className="tabs" role="tablist" aria-label="Review sections">
            {tabs.map((t) => (
              <button
                key={t}
                id={`tab-${t}`}
                role="tab"
                aria-selected={tab === t}
                aria-controls="inspector-panel"
                disabled={busy}
                onClick={() => setTab(t)}
              >
                {t}
                {t === "Questions"
                  ? " " + (summary?.unresolvedQuestions ?? 0)
                  : t === "Conflicts"
                    ? " " + (summary?.conflicts ?? 0)
                    : ""}
              </button>
            ))}
          </div>
          <div
            role="tabpanel"
            id="inspector-panel"
            aria-labelledby={`tab-${tab}`}
          >
            {tab === "Revisions" ? (
              <>
                <div className="filters">
                  <input
                    aria-label="Search revisions"
                    type="search"
                    placeholder="Search revisions"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <select
                    aria-label="Filter revisions"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    {[
                      "All",
                      "Direct",
                      "Indirect",
                      "Pending",
                      "Approved",
                      "Rejected",
                    ].map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </div>
                <div className="list">
                  {visible.map((r) => (
                    <RevisionCard
                      key={r.id}
                      revision={r}
                      number={numbers[r.id]}
                      selected={r.id === view.selectedRevisionId}
                      onSelect={() => actions.selectRevision(r.id)}
                      view={view}
                      actions={actions}
                    />
                  ))}
                  {!visible.length && (
                    <p className="empty">No revisions match these filters.</p>
                  )}
                </div>
              </>
            ) : (
              <div className="list aux-list">
                {tab === "Questions" ? (
                  <>
                    {analysis.clarifications.map((q) => (
                      <QuestionCard
                        key={`${q.id}:${q.answer}`}
                        question={q}
                        view={view}
                        actions={actions}
                        onSelect={select}
                      />
                    ))}
                    {!analysis.clarifications.length && (
                      <p className="empty">No clarification questions.</p>
                    )}
                    <details className="notice">
                      <summary>Reanalyze with recorded answers</summary>
                      <p className="small">
                        Successful reanalysis replaces proposals and resets
                        review decisions. Failure preserves your review.
                      </p>
                      <button
                        disabled={busy}
                        onClick={() => {
                          if (
                            window.confirm(
                              "Replace proposals and reset review decisions using the recorded answers?",
                            )
                          )
                            void actions.analyze();
                        }}
                      >
                        Reanalyze artwork
                      </button>
                    </details>
                  </>
                ) : tab === "Conflicts" ? (
                  <>
                    {analysis.conflicts.map((c) => (
                      <ConflictCard
                        key={`${c.id}:${c.resolutionNote}`}
                        conflict={c}
                        view={view}
                        actions={actions}
                        onSelect={select}
                      />
                    ))}
                    {!analysis.conflicts.length && (
                      <p className="empty">No conflicts.</p>
                    )}
                    {analysis.dependencies.map((d) => (
                      <div className="notice" key={d.id}>
                        <strong>Future dependency</strong>
                        <p className="small">{d.description}</p>
                        <p className="small">{d.nextAction}</p>
                      </div>
                    ))}
                  </>
                ) : (
                  <ProtectedPanel view={view} actions={actions} />
                )}
              </div>
            )}
          </div>
        </section>
      </div>
      <section className="review-footer panel">
        <div className="row between">
          <div>
            <strong>
              {summary?.approved ?? 0} approved · {summary?.rejected ?? 0}{" "}
              rejected · {summary?.pending ?? 0} pending
            </strong>
            <div className="small">
              {view.blockers.length
                ? "Complete these items to finalize."
                : "Review complete. The package is ready to finalize."}
            </div>
            {view.blockers.length > 0 && (
              <ul className="blockers">
                {view.blockers.map((b, i) => (
                  <li key={i}>
                    <button
                      className="blocker-link"
                      disabled={busy}
                      onClick={() => focusBlocker(b.entityId)}
                    >
                      <strong>{analysis.revisions.find(r => r.id === b.entityId)?.element
                        || analysis.clarifications.find(q => q.id === b.entityId)?.question
                        || analysis.conflicts.find(c => c.id === b.entityId)?.description
                        || analysis.protectedElements.find(p => p.id === b.entityId)?.element
                        || "Review required"}</strong>
                      {" — "}{analysis.protectedElements.some(p => p.id === b.entityId)
                        ? "Confirm protection or exclude this element."
                        : analysis.revisions.some(r => r.id === b.entityId) && b.message === "Review this proposed revision."
                          ? "Open the revision, verify its location and accept, edit or reject it."
                          : b.message}
                      {" "}<small>({b.entityId})</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="row">
            <button disabled={busy} onClick={actions.openPackage}>
              Preview draft
            </button>
            <button
              className="primary"
              disabled={busy || view.blockers.length > 0}
              onClick={actions.finalize}
            >
              Approve &amp; generate brief
            </button>
          </div>
        </div>
      </section>
      {!!analysis.warnings.length && (
        <div className="notice warn">
          <strong>Analysis warnings</strong>
          <ul>
            {analysis.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}
      <details className="notice source-panel">
        <summary>Original request and source references</summary>
        <EvidencePanel
          email={view.email}
          revision={selected}
          clarifications={analysis.clarifications}
        />
      </details>
    </div>
  );
}
