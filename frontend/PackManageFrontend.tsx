"use client";
import { useState } from "react";
import type { FrontendProps } from "../lib/frontend";
import { Landing } from "./components/landing/Landing";
import { CreateWorkspace } from "./components/create/CreateWorkspace";
import { ReviewWorkspace } from "./components/review/ReviewWorkspace";
import { DesignerHandoff } from "./components/package/DesignerHandoff";
import { Dialog, Icon, Spinner } from "./components/shared/UI";
import "./styles/packmanage.css";

/** Controlled visual layer. Workspace state remains owned by useWorkspace. */
export function PackManageFrontend({ view, actions }: FrontendProps) {
  const [landing, setLanding] = useState(true);
  const [inputsOpen, setInputsOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const busy = view.isUploading || view.isAnalyzing || view.isExporting;
  const screen = landing ? "landing" : inputsOpen ? "create" : view.screen;
  function reset() {
    actions.reset();
    setInputsOpen(false);
    setResetOpen(false);
  }
  return (
    <div className="pm-app">
      <header className="top">
        <button
          className="brand"
          disabled={busy}
          onClick={() => setLanding(true)}
        >
          <span className="logo">
            <Icon name="box" />
          </span>
          PackManage
        </button>
        {screen === "landing" ? (
          <nav aria-label="Main navigation">
            <button
              className="quiet"
              onClick={() => {
                const section = document.getElementById("how-it-works");
                section?.scrollIntoView({
                  behavior: window.matchMedia(
                    "(prefers-reduced-motion: reduce)",
                  ).matches
                    ? "auto"
                    : "smooth",
                });
                section?.focus({ preventScroll: true });
              }}
            >
              How it works
            </button>
          </nav>
        ) : (
          <nav className="steps" aria-label="Workflow">
            {["Inputs", "Review", "Handoff"].map((step, i) => (
              <span key={step}>
                {i > 0 && <span aria-hidden="true"> / </span>}
                {i ===
                (screen === "create" ? 0 : screen === "review" ? 1 : 2) ? (
                  <strong>{step}</strong>
                ) : (
                  step
                )}
              </span>
            ))}
            <button
              className="quiet"
              disabled={busy}
              onClick={() => setResetOpen(true)}
            >
              Reset workspace
            </button>
          </nav>
        )}
      </header>
      <main>
        {!landing && screen !== "review" && view.error && (
          <div className="shell error-banner">
            <p className="notice error" role="alert">
              {view.error}
            </p>
          </div>
        )}
        {screen === "landing" ? (
          <Landing
            onStart={() => {
              setLanding(false);
              setInputsOpen(true);
            }}
          />
        ) : screen === "create" ? (
          <CreateWorkspace
            onReview={() => {
              setInputsOpen(false);
              actions.backToReview();
            }}
            key={
              view.artwork
                ? view.artwork.fileName +
                  view.artwork.originalFile.size +
                  view.artwork.originalFile.lastModified
                : "empty"
            }
            view={view}
            actions={{
              ...actions,
              analyze: async () => {
                setInputsOpen(false);
                await actions.analyze();
              },
            }}
          />
        ) : screen === "review" ? (
          <ReviewWorkspace
            view={view}
            actions={actions}
            onInputs={() => setInputsOpen(true)}
          />
        ) : (
          <DesignerHandoff view={view} actions={actions} />
        )}
      </main>
      {!landing && view.isAnalyzing && view.analysis && (
        <div className="notice toast" role="status">
          <Spinner>Analyzing artwork…</Spinner>
        </div>
      )}
      {resetOpen && (
        <Dialog title="Reset workspace?" onClose={() => setResetOpen(false)}>
          <p>
            Clear the uploaded artwork, email and review decisions from this
            session?
          </p>
          <div className="row">
            <button onClick={() => setResetOpen(false)}>Keep working</button>
            <button className="primary" onClick={reset}>
              Reset workspace
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
