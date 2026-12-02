"use client";
import { useRef, useState } from "react";
import type { FrontendProps } from "../../../lib/frontend";
import { pageCoverage } from "../../../lib/export/package-data";
import { Icon, Spinner } from "../shared/UI";

export function CreateWorkspace({ view, actions, onReview }: FrontendProps & { onReview(): void }) {
  const input = useRef<HTMLInputElement>(null);
  const emailInput = useRef<HTMLTextAreaElement>(null);
  const [drag, setDrag] = useState(false);
  const [pages, setPages] = useState(
    () => view.artwork?.pages.map((p) => p.pageNumber).join(",") ?? "1",
  );
  const [localError, setLocalError] = useState("");
  const busy = view.isUploading || view.isAnalyzing || view.isExporting;
  const artwork = view.artwork;
  const coverage = artwork ? pageCoverage(artwork) : null;
  const loadedPages = artwork?.pages.map((p) => p.pageNumber).sort((a, b) => a - b).join(",");
  const pagesChanged = !!artwork && loadedPages !== pages;
  async function upload(file?: File) {
    if (!file || busy) return;
    setLocalError("");
    await actions.uploadArtwork(file);
  }
  function applyPages() {
    const chosen = pages.split(",").map((p) => Number(p.trim()));
    if (
      !artwork ||
      chosen.length > 4 ||
      !chosen.length ||
      new Set(chosen).size !== chosen.length ||
      chosen.some(
        (p) => !Number.isInteger(p) || p < 1 || p > artwork.totalPages,
      )
    ) {
      setLocalError(
        "Select one to four unique page numbers within this artwork.",
      );
      return;
    }
    setLocalError("");
    void actions.uploadArtwork(artwork.originalFile, chosen);
  }
  return (
    <div className="shell">
      <div className="heading">
        <div className="eyebrow">Revision inputs</div>
        <h1>Create a revision</h1>
        <p>
          Add the current packaging artwork and the original product team email.
        </p>
      </div>
      <div className="create-grid">
        <section className="panel pad stack">
          <div className="row between">
            <h2>Current artwork</h2>
            {artwork && (
              <div className="row">
                <button disabled={busy} onClick={() => input.current?.click()}>
                  Replace
                </button>
                <button
                  className="quiet"
                  disabled={busy}
                  onClick={() => {
                    if (
                      view.analysis &&
                      !window.confirm(
                        "Remove artwork and clear the current review?",
                      )
                    )
                      return;
                    const email = view.email;
                    actions.reset();
                    actions.setEmail(email);
                  }}
                >
                  Remove
                </button>
              </div>
            )}
          </div>
          <input
            ref={input}
            type="file"
            accept="application/pdf,image/png,image/jpeg"
            aria-label="Upload artwork"
            hidden
            disabled={busy}
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {!artwork ? (
            <div
              className={`drop ${drag ? "drag" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                void upload(e.dataTransfer.files[0]);
              }}
            >
              <Icon name="upload" />
              <strong>Drop your artwork here</strong>
              <small>PDF, PNG or JPEG · Up to 20 MiB</small>
              <button disabled={busy} onClick={() => input.current?.click()}>
                Browse files
              </button>
            </div>
          ) : (
            <>
              <strong>{artwork.fileName}</strong>
              <small>
                {(artwork.originalFile.size / 1024).toFixed(0)} KB ·{" "}
                {artwork.totalPages} original pages
              </small>
              <div className="preview-small">
                <img
                  src={artwork.pages[0]?.previewUrl}
                  alt="Uploaded artwork preview"
                />
              </div>
              {artwork.totalPages > 1 && (
                <div className="stack">
                  <div
                    className="row page-picks"
                    aria-label="Select artwork pages"
                  >
                    {Array.from({ length: artwork.totalPages }, (_, i) => {
                      const n = i + 1;
                      const chosen = pages
                        .split(",")
                        .map(Number)
                        .filter((n) => Number.isInteger(n) && n > 0);
                      return (
                        <label className="small" key={n}>
                          <input
                            type="checkbox"
                            disabled={busy}
                            checked={chosen.includes(n)}
                            onChange={(e) => {
                              if (e.target.checked && chosen.length >= 4) {
                                setLocalError(
                                  "Select up to four artwork pages.",
                                );
                                return;
                              }
                              setPages(
                                (e.target.checked
                                  ? [...chosen, n]
                                  : chosen.filter((p) => p !== n)
                                )
                                  .sort((a, b) => a - b)
                                  .join(","),
                              );
                              setLocalError("");
                            }}
                          />{" "}
                          Page {n}
                        </label>
                      );
                    })}
                  </div>
                  <button disabled={busy || !pages} onClick={applyPages}>
                    Load selected pages
                  </button>
                  <small>
                    Choose up to four pages. Load your selection before
                    analyzing.
                  </small>
                </div>
              )}
              <small>
                Selected pages {coverage?.selected.join(", ")} · Excluded pages{" "}
                {coverage?.excluded.join(", ") || "None"}
              </small>
            </>
          )}
          {view.isUploading && <Spinner>Preparing artwork…</Spinner>}
        </section>
        <section className="panel pad stack">
          <h2>Change-request email</h2>
          <label className="stack">
            <span className="small">
              Include all requested changes, notes and dependencies.
            </span>
            <textarea
              aria-label="Change-request email"
              ref={emailInput}
              rows={11}
              maxLength={12000}
              disabled={busy}
              value={view.email}
              placeholder="Paste the product team’s email here…"
              onChange={(e) => actions.setEmail(e.target.value)}
            />
          </label>
          <div className="row between">
            <button
              disabled={busy}
              onClick={async () => {
                try {
                  const text = await navigator.clipboard.readText();
                  if (text) actions.setEmail(text);
                } catch {
                  emailInput.current?.focus();
                  setLocalError("Paste the email with Ctrl+V or ⌘V.");
                }
              }}
            >
              Paste email
            </button>
            <small>{view.email.length} / 12000 characters</small>
          </div>
        </section>
      </div>
      {localError && (
        <p className="notice error" role="alert">
          {localError}
        </p>
      )}
      <div className="panel create-footer row between">
        <p className="small">
          {view.isAnalyzing ? (
            <Spinner>Analyzing artwork…</Spinner>
          ) : !artwork ? (
            "Upload artwork to continue."
          ) : !view.email.trim() ? (
            "Add the change-request email to continue."
          ) : pagesChanged ? (
            "Load your selected pages before analyzing."
          ) : (
            "Artwork and email will be analyzed with Gemini."
          )}
        </p>
        <div className="row">
          {view.analysis && (
            <button disabled={busy} onClick={onReview}>Return to review</button>
          )}
          <button
            className="primary"
            disabled={busy || !artwork || !view.email.trim() || pagesChanged}
            onClick={() => void actions.analyze()}
          >
            Analyze artwork
          </button>
        </div>
      </div>
    </div>
  );
}
