
# PackManage — Requirements Specification

- Version: 1.0
- Status: Proposed Engineering Baseline
- Project Type: Hackathon MVP
- Development Duration: One Day
- Target Budget: Zero Cost
- Deployment Target: Vercel

---

## 1. Product Overview

PackManage is an AI-powered packaging artwork revision and design
handoff assistant that helps brand managers convert informal product
change requests into accurate, visually annotated and actionable
design briefs.

The application analyzes the existing packaging artwork alongside
a product change request email, identifies affected textual and
graphical elements, discovers downstream implications, requests
missing information and generates a human-approved revision package.

PackManage does not redesign packaging. It identifies what needs
to change, where it needs to change and why.

---

## 2. Problem Statement

### 2.1 Primary Problem

Product teams frequently communicate packaging changes through
informal emails that do not explicitly describe every affected
artwork element.

Brand managers must manually interpret these requirements,
inspect existing packaging, identify downstream implications
and prepare detailed instructions for design agencies.

This process creates opportunities for:

- Misinterpretation of product requirements.
- Overlooked artwork changes.
- Inconsistent information across packaging panels.
- Unnecessary communication between stakeholders.
- Repeated artwork revision cycles.
- Incorrect product information reaching production.
- Accidental modification of unaffected design elements.

### 2.2 Example

A product team requests that a product's flavour be changed
from peach to orange.

The email may explicitly mention the flavour change but omit:

- Product flavour name on the front panel.
- Peach illustrations.
- Flavour descriptions on the back panel.
- Ingredient list implications.
- Existing peach-related marketing claims.

PackManage must identify these potentially affected elements
and distinguish confirmed changes from changes requiring
further information.

---

## 3. Stakeholders

### 3.1 Primary User — Brand Manager

Responsibilities:

- Receive product change requests.
- Interpret product requirements.
- Identify affected packaging elements.
- Obtain missing product information.
- Approve revision instructions.
- Communicate approved changes to the design agency.

PackManage must reduce the brand manager's manual workload
while preserving their decision-making authority.

### 3.2 Secondary User — Packaging Designer

Responsibilities:

- Receive approved revision instructions.
- Locate affected artwork elements.
- Execute textual and graphical changes.
- Preserve unaffected artwork elements.

The designer receives the final annotated artwork and
structured revision brief.

A separate designer account is not required for the MVP.

### 3.3 Information Provider — Product Team

Responsibilities:

- Communicate product changes.
- Supply updated product specifications.
- Provide missing or approved information when requested.

The product team does not need direct access to PackManage
in the MVP.

---

## 4. Product Objectives

### OBJ-01 — Requirement Understanding

Automatically extract actionable requirements from informal
product change request emails.

### OBJ-02 — Artwork Understanding

Identify relevant textual and graphical elements in the
existing packaging artwork.

### OBJ-03 — Change Impact Analysis

Discover both explicitly requested changes and potentially
affected downstream artwork elements.

### OBJ-04 — Visual Grounding

Associate every locatable revision with its corresponding
region on the original artwork.

### OBJ-05 — Decision Assistance

Identify missing information, ambiguities and conflicts
requiring human clarification.

### OBJ-06 — Human Approval

Allow the brand manager to accept, edit or reject every
proposed revision.

### OBJ-07 — Design Handoff

Generate a synchronized annotated artwork and structured
revision brief for the design agency.

### OBJ-08 — Cost Efficiency

Operate using free-tier services and open-source libraries
without requiring paid API subscriptions.

---

## 5. Product Differentiation

PackManage is not simply an email summarizer or an artwork
annotation tool.

Its core differentiators are:

1. Multimodal understanding of text and graphics.
2. Discovery of indirect packaging change implications.
3. Intelligent clarification of missing information.
4. Visual localization of affected artwork elements.
5. Traceability between requirements, artwork and decisions.
6. Human-approved design handoff.

The central innovation is visual change impact analysis.

---

## 6. Product Inputs

### IN-01 — Existing Packaging Artwork

Supported formats:

- PDF
- PNG
- JPEG

The artwork may contain:

- Product names.
- Brand logos.
- Marketing copy.
- Ingredient lists.
- Nutrition information.
- Product illustrations.
- Product photographs.
- Barcodes.
- Net quantity declarations.
- Legal and regulatory information.
- Multiple packaging panels.

The original artwork must remain unchanged.

### IN-02 — Product Change Request

The brand manager pastes the informal email received from
the product team into a text input.

Example:

"Increase the pack weight from 480 g to 600 g. Replace
honey with date syrup and use sunflower oil only.
Update the marketing tagline. The new barcode will
be supplied next week, so leave the barcode area empty."

### IN-03 — Clarification Answers

Optional additional information supplied by the brand manager
after the initial AI analysis.

Examples:

- Approved nutritional values.
- Updated ingredient information.
- Confirmed marketing copy.
- Packaging dimensions.
- Confirmation of ambiguous requirements.

---

## 7. Functional Requirements

### FR-01 — Artwork Upload

Priority: P0

The system shall allow the user to upload existing packaging
artwork in PDF, PNG or JPEG format.

The system shall:

- Validate the file type.
- Validate the file size.
- Display the uploaded artwork.
- Support page selection for multi-page PDFs.
- Preserve the original file for final export.
- Display meaningful errors for unsupported files.

### FR-02 — Change Request Input

Priority: P0

The system shall allow the user to paste a product change
request email.

The system shall:

- Validate that the email is not empty.
- Preserve the original email.
- Assign stable reference IDs to email sentences or lines.
- Associate revision proposals with relevant email references.

### FR-03 — Requirement Extraction

Priority: P0

The system shall use AI to extract explicit actionable
requirements from the supplied email.

Each requirement shall contain:

- Unique requirement ID.
- Requested action.
- Relevant source text.
- Source reference.

### FR-04 — Artwork Understanding

Priority: P0

The system shall analyze the uploaded artwork using
multimodal AI and available document text extraction.

The system shall identify relevant:

- Textual elements.
- Graphical elements.
- Product information.
- Marketing claims.
- Nutrition information.
- Ingredient declarations.
- Packaging layout regions.

### FR-05 — Direct Change Detection

Priority: P0

The system shall identify artwork elements directly affected
by explicit email requirements.

Example:

Email: Increase net weight to 600 g.

Artwork: 480 g.

Proposed revision: Replace 480 g with 600 g.

### FR-06 — Indirect Change Detection

Priority: P0

The system shall identify potentially affected artwork
elements that are not explicitly mentioned in the email.

Example:

Email: Replace honey with date syrup.

Potential implications:

- Ingredient list.
- Honey-related marketing claims.
- Honey illustrations.
- Nutrition information.

Indirect changes shall be presented as proposals requiring
human review.

The system shall not assume that every potential implication
requires a confirmed change.

### FR-07 — Conflict Detection

Priority: P0

The system shall identify contradictory information between
the email and the existing artwork.

Example:

The email states that the existing product weight is 480 g,
but the uploaded artwork displays 500 g.

The system shall flag the discrepancy and request
confirmation where necessary.

### FR-08 — Missing Information Detection

Priority: P0

The system shall identify information required to complete
a revision that cannot be safely inferred.

The system shall never invent:

- Nutritional values.
- Barcodes.
- Ingredient proportions.
- Regulatory declarations.
- Product specifications.
- Approved marketing claims.

Unknown replacement values shall remain unresolved until
the user supplies or approves the necessary information.

### FR-09 — Clarification Questions

Priority: P0

The system shall generate targeted clarification questions.

Each question shall include:

- Unique question ID.
- Question text.
- Reason for asking.
- Affected revision IDs.
- Blocking or non-blocking classification.
- Answer status.

Questions shall not request information already provided
in the email.

The brand manager shall be able to:

- Answer a question.
- Defer a question.
- Review affected revision proposals.

### FR-10 — Visual Artwork Annotation

Priority: P0

The system shall annotate affected regions on the original
artwork.

Annotations shall support:

- Textual elements.
- Graphical elements.
- Unique revision IDs.
- Bounding boxes.
- Current values.
- Proposed replacement values.
- Revision status.

The original artwork shall not be modified.

Annotations shall be rendered as a separate overlay.

If an element cannot be reliably located, the system shall
mark its location as requiring manual verification.

### FR-11 — Linked Artwork and Revision Brief

Priority: P0

The system shall maintain synchronization between visual
annotations and revision records.

Selecting a revision shall highlight its corresponding
artwork region.

Selecting an annotation shall open its corresponding
revision details.

Editing a revision shall update both the visual annotation
and the revision brief.

### FR-12 — Brand Manager Review

Priority: P0

The brand manager shall be able to:

- Accept a proposed revision.
- Edit a proposed revision.
- Reject a proposed revision.
- Answer clarification questions.
- Inspect supporting evidence.
- Review source email references.
- Inspect affected artwork regions.

No AI-generated revision shall be automatically approved.

### FR-13 — Annotation Correction

Priority: P1

The brand manager should be able to correct inaccurate
annotation positions.

If full bounding-box editing is not feasible within the
hackathon deadline, the system must at minimum allow
unreliable locations to be flagged for manual verification.

### FR-14 — Protected Elements

Priority: P0

The system shall identify artwork elements that should
remain unchanged.

Examples:

- Brand logo.
- Unaffected product name.
- Existing brand identity.
- Unaffected illustrations.
- Unchanged product information.

Protected elements shall be proposed by AI and remain
subject to human review.

### FR-15 — Revision Brief Generation

Priority: P0

The system shall generate a structured revision brief
containing the following columns:

| ID | Element | Current Value on Artwork | New Value | Location on Artwork | Reason for Change | Source |
|----|---------|--------------------------|-----------|---------------------|-------------------|--------|

Each revision ID shall correspond to its artwork annotation.

The revision brief shall include:

- Approved changes.
- Protected elements.
- Outstanding dependencies.
- Unresolved information.
- Relevant source references.

Rejected revisions shall not appear as approved instructions.

### FR-16 — Revision Package Export

Priority: P0

The system shall generate a downloadable PDF containing:

1. Product and revision information.
2. Annotated original artwork.
3. Structured revision brief.
4. Do-not-change instructions.
5. Pending information and dependencies.
6. Approval status.

Draft exports shall be clearly distinguished from approved
revision packages.

### FR-17 — Finalization Validation

Priority: P0

The system shall prevent final approval when:

- Blocking clarification questions remain unanswered.
- Required replacement values remain unknown.
- Required revision decisions remain pending.
- Critical artwork locations remain unverified.

An explicitly authorized deferred action, such as leaving
a barcode area blank, may be approved as an instruction
while the future dependency remains documented.

Draft export shall remain available.

### FR-18 — Analysis Summary

Priority: P0

The review workspace shall display dynamically calculated
summary information:

- Explicitly requested changes.
- Indirectly discovered changes.
- Detected conflicts.
- Unresolved clarification questions.
- Approved revisions.
- Pending revisions.

### FR-19 — Workspace Persistence

Priority: P1

The system should preserve the active workspace locally
in the browser where practical.

No external database is required.

### FR-20 — CSV Export

Priority: P1

The system may provide CSV export of the revision table
if the mandatory functionality is complete.

---

## 8. Non-Functional Requirements

### NFR-01 — Cost

The MVP shall target zero operating cost using free-tier
services and open-source libraries.

No paid API or infrastructure dependency shall be introduced
without explicit approval.

### NFR-02 — Usability

The application shall provide a simple workflow requiring
minimal technical knowledge.

The primary interface shall be optimized for desktop
brand-manager workflows.

### NFR-03 — Performance

The application should aim to complete ordinary artwork
analysis within 60 seconds, subject to external AI latency
and free-tier limitations.

The interface shall display a loading state during analysis.

### NFR-04 — Reliability

The application shall handle:

- Invalid uploads.
- Invalid AI responses.
- Network failures.
- API quota exhaustion.
- Unsupported artwork.
- Missing information.
- Export failures.

Failures shall not silently produce fabricated results.

### NFR-05 — Security

AI API credentials shall remain server-side.

The system shall validate all incoming requests and
AI-generated responses.

Uploaded emails and artwork shall be treated as untrusted
data rather than executable instructions.

### NFR-06 — Privacy

Artwork shall not be permanently stored on a server.

The application shall disclose that artwork and email
content are transmitted to an external AI provider.

Confidential commercial artwork should not be submitted
without appropriate authorization and review of the
provider's data usage terms.

### NFR-07 — Maintainability

The implementation shall separate:

- AI integration.
- Data validation.
- Business logic.
- Visual annotations.
- User interface.
- Export functionality.

### NFR-08 — Deployability

The application shall be deployable to Vercel using
environment variables for server-side configuration.

### NFR-09 — Accessibility

The interface shall provide:

- Readable typography.
- Clear action labels.
- Sufficient contrast.
- Keyboard-accessible controls where practical.
- Status labels that do not rely exclusively on colour.

### NFR-10 — Data Integrity

Annotations and revision briefs shall derive from the
same revision records.

The system shall preserve the original artwork and
original email throughout the workflow.

---

## 9. User Journey

### Stage 1 — Create Revision

The brand manager:

1. Uploads existing artwork.
2. Pastes the product change request email.
3. Initiates analysis.

### Stage 2 — AI Analysis

The system:

1. Extracts requested changes.
2. Understands existing artwork.
3. Identifies affected elements.
4. Discovers indirect implications.
5. Detects conflicts.
6. Generates clarification questions.
7. Produces visual annotations.

### Stage 3 — Review Workspace

The brand manager:

1. Reviews the analysis summary.
2. Inspects affected artwork regions.
3. Reviews proposed changes and evidence.
4. Answers clarification questions.
5. Accepts, edits or rejects revisions.
6. Reviews protected elements.

### Stage 4 — Finalize Revision

The system:

1. Validates approval status.
2. Identifies outstanding blockers.
3. Generates the revision package.
4. Enables the appropriate export.

### Stage 5 — Design Handoff

The designer receives:

- Annotated artwork.
- Approved revision brief.
- Protected element instructions.
- Documented pending dependencies.

---

## 10. MVP Scope

### P0 — Mandatory

- Artwork upload and preview.
- Product email input.
- Real multimodal AI analysis.
- Direct change detection.
- Indirect change detection.
- Conflict detection.
- Clarification questions.
- Visual artwork annotations.
- Linked annotation and revision selection.
- Accept, edit and reject functionality.
- Protected element instructions.
- Finalization validation.
- PDF revision package export.
- Vercel deployment.

### P1 — Optional

- Local browser persistence.
- Advanced annotation editing.
- CSV export.
- Additional UI refinements.

### P2 — Out of Scope

- Automatic artwork redesign.
- AI image generation.
- Nano Banana integration.
- Adobe Illustrator integration.
- Gmail or Outlook integration.
- Authentication and user management.
- Multi-user collaboration.
- Cloud databases.
- Enterprise workflow management.
- Regulatory compliance certification.
- RAG pipelines.
- Multi-agent AI frameworks.
- Automated print-ready artwork generation.

---

## 11. Acceptance Criteria

| ID | Scenario | Expected Result |
|----|----------|-----------------|
| AC-01 | Upload valid artwork | Artwork is displayed successfully |
| AC-02 | Submit empty email | Analysis is prevented with a validation message |
| AC-03 | Submit artwork and email | Real AI analysis is performed |
| AC-04 | Change the email requirements | Analysis reflects the new requirements |
| AC-05 | Request a weight change | Relevant weight declarations are identified |
| AC-06 | Request a flavour change | Related text and graphics are identified for review |
| AC-07 | Request a recipe change | Potential downstream implications are identified |
| AC-08 | Omit nutrition values | AI asks for clarification instead of inventing values |
| AC-09 | Select a revision | Corresponding artwork region is highlighted |
| AC-10 | Select an annotation | Corresponding revision details are displayed |
| AC-11 | Edit a revision | Annotation and brief remain synchronized |
| AC-12 | Reject a revision | Revision is excluded from approved instructions |
| AC-13 | Answer a clarification | Relevant revision information is updated |
| AC-14 | Leave a blocking question unresolved | Final approval is prevented |
| AC-15 | Export a draft | Unresolved items are clearly identified |
| AC-16 | Export an approved package | PDF contains annotations and approved revision brief |
| AC-17 | Gemini API fails | Meaningful error is displayed without fabricated results |
| AC-18 | Deploy to Vercel | Application works through a hosted URL |

---

## 12. Definition of Done

The MVP is complete when:

- The application accepts real artwork and email inputs.
- The AI produces dynamic, structured analysis.
- Both textual and graphical changes can be identified.
- Affected artwork regions can be annotated.
- Missing information can be clarified.
- The brand manager can review individual revisions.
- Approved changes produce a synchronized revision package.
- The application is accessible through a Vercel URL.
- No paid services are required for the demonstrated workflow.
- Essential functionality has been tested.

---

## 13. Technical Feasibility Gates

Before full implementation, verify:

1. Availability of a suitable free-tier Gemini model.
2. Gemini API connectivity.
3. Multimodal structured JSON output.
4. Text and graphical element localization accuracy.
5. PDF rendering and text extraction compatibility.
6. Vercel request-size and execution-time constraints.
7. Client-side PDF export functionality.

The exact Gemini model shall remain configurable.

If a proposed technical approach is unsuitable, the
implementation agent may recommend alternatives while
preserving the product requirements and zero-cost constraint.

---

## 14. Product Success Statement

PackManage succeeds when a brand manager can transform
an informal product change request into a complete,
visually grounded and human-approved design revision
package without manually inspecting and documenting
every affected packaging element.
