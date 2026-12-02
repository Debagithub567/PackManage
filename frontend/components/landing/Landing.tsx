"use client";
import { Icon } from "../shared/UI";
export interface LandingProps {
  onStart(): void;
}
export function Landing({ onStart }: LandingProps) {
  return (
    <div className="landing">
      <section className="hero">
        <div>
          <div className="eyebrow">Packaging artwork review</div>
          <h1>
            Every change.<span>Precisely in place.</span>
          </h1>
          <p>
            Turn product change requests into visually grounded artwork
            revisions and designer-ready briefs. Less guesswork. Better
            handoffs.
          </p>
          <div className="row">
            <button className="primary" onClick={onStart}>
              Start a revision
            </button>
          </div>
        </div>
        <div
          className="product-story"
          aria-label="An email request is connected to an artwork location and a designer instruction"
        >
          <div className="request-card">
            <div className="row">
              <Icon name="mail" />
              <span className="eyebrow">Product team email</span>
            </div>
            <p>
              “We’re moving Berry Crunch
              <br />
              from <span className="old-value">480 g</span> to{" "}
              <strong>600 g</strong>.”
            </p>
          </div>
          <div className="story-connector">
            <span></span>
            <small>Locate on artwork</small>
          </div>
          <div className="location-card">
            <div className="row between">
              <span className="eyebrow">Original artwork</span>
              <small>Front panel</small>
            </div>
            <div className="silver-pack">
              <div className="pack-brand">DANCING FISH</div>
              <div className="pack-name">
                Berry
                <br />
                Crunch
              </div>
              <div className="pack-category">GRANOLA</div>
              <div className="weight-focus">
                <span className="pin">1</span>NET WT 480 g
              </div>
            </div>
            <div className="location-label">
              <Icon name="focus" /> Net weight · Lower left
            </div>
          </div>
          <div className="story-connector short">
            <span></span>
          </div>
          <div className="instruction-card">
            <div className="row between">
              <span className="eyebrow">Designer instruction</span>
              <span className="badge">Revision 01</span>
            </div>
            <div className="weight-change">
              <span>480 g</span>
              <i aria-hidden="true">/</i>
              <strong>600 g</strong>
            </div>
            <p>Replace the front-panel net weight.</p>
            <div className="instruction-source">
              Source · Product team email
            </div>
          </div>
        </div>
      </section>
      <section
        id="how-it-works"
        className="features"
        tabIndex={-1}
        aria-label="How PackManage works"
      >
        {[
          {
            icon: "mail",
            title: "Understand the request.",
            text: "Capture requested updates and find related changes.",
          },
          {
            icon: "focus",
            title: "Locate every change.",
            text: "Review proposed edits on the original artwork.",
          },
          {
            icon: "file",
            title: "Handoff with clarity.",
            text: "Send approved instructions, evidence and protections.",
          },
        ].map((feature) => (
          <article className="feature" key={feature.title}>
            <Icon name={feature.icon as "mail" | "focus" | "file"} />
            <h3>{feature.title}</h3>
            <p>{feature.text}</p>
          </article>
        ))}
      </section>
      <footer className="footer">
        <span>PackManage</span>
        <span>Artwork revisions. Ready for handoff.</span>
      </footer>
    </div>
  );
}
