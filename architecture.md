
# PackManage — System Architecture

## High-Level Design (HLD)

- Version: 1.0
- Status: Proposed Engineering Baseline
- Related Document: requirements.md
- Architecture Style: Modular Full-Stack Monolith
- Deployment Platform: Vercel
- Target Infrastructure Cost: Zero
- Development Duration: One Day

---

## 1. Architecture Goal

Design and implement a lightweight multimodal AI application
that converts informal product change requests into visually
grounded, explainable and human-approved packaging artwork
revision instructions.

The architecture must prioritize:

- Fast implementation.
- End-to-end functionality.
- Zero-cost operation.
- Reliable visual annotations.
- Human decision-making authority.
- Maintainability.
- Simple deployment.
- Minimum infrastructure complexity.

The architecture is intended for a functional hackathon MVP,
not an enterprise-scale production platform.

---

## 2. Architectural Principles

### AP-01 — AI for Intelligence

Use AI for tasks requiring interpretation, reasoning and
visual understanding.

These include:

- Email requirement extraction.
- Artwork understanding.
- Direct change identification.
- Indirect change discovery.
- Conflict detection.
- Clarification generation.
- Graphical element localization.

### AP-02 — Deterministic Software for Precision

Use traditional software for:

- File validation.
- PDF rendering.
- Coordinate transformation.
- Annotation rendering.
- Data validation.
- State management.
- Approval logic.
- Export generation.

AI shall not be responsible for deterministic operations
that can be implemented reliably through conventional code.

### AP-03 — Human-in-the-Loop

AI proposes revisions.

The brand manager reviews and approves revisions.

The system exports approved instructions.

AI shall not independently authorize changes.

### AP-04 — Single Source of Truth

Every revision shall exist as a structured revision record.

Both visual annotations and written revision instructions
shall derive from the same record.

### AP-05 — Preserve Original Artwork

The uploaded artwork shall remain unchanged.

Visual annotations shall exist in a separate overlay layer.

### AP-06 — Minimize External Dependencies

Use a single full-stack application and one external
AI provider.

Avoid separate backend deployments, cloud databases,
message queues and unnecessary infrastructure.

### AP-07 — Cost Awareness

Prefer open-source libraries and free-tier services.

Minimize unnecessary AI calls.

The selected model and deployment configuration shall
be verified against current free-tier limitations.

---

## 3. System Context

```mermaid
flowchart LR
    PT[Product Team]
    BM[Brand Manager]
    PM[PackManage]
    AI[Gemini API]
    DA[Design Agency]

    PT -->|Informal Change Request| BM
    BM -->|Artwork and Email| PM
    PM -->|Multimodal Analysis Request| AI
    AI -->|Structured Analysis| PM
    PM -->|Proposed Revisions and Questions| BM
    BM -->|Answers and Approval| PM
    PM -->|Approved Revision Package| BM
    BM -->|Design Handoff| DA
```

### External Actors

Product Team:

- Provides change requests.
- Supplies authoritative product specifications.

Brand Manager:

- Primary application user.
- Provides inputs.
- Reviews and approves revisions.

Design Agency:

- Receives the final revision package.
- Executes the approved artwork changes.

Gemini API:

- External multimodal reasoning service.
- Produces structured analysis proposals.

---

## 4. Technology Stack

| Layer | Proposed Technology | Purpose |
|-------|---------------------|---------|
| Application Framework | Next.js App Router | Full-stack application |
| Language | TypeScript | Type safety |
| UI Framework | React | Interactive user interface |
| Styling | Tailwind CSS | Rapid UI development |
| UI Components | shadcn/ui | Reusable interface components |
| Icons | Lucide React | Interface icons |
| AI Provider | Google Gemini API | Multimodal reasoning |
| AI SDK | @google/genai | Server-side Gemini integration |
| PDF Processing | PDF.js / pdfjs-dist | Rendering and text extraction |
| Annotation Rendering | SVG | Precise visual overlays |
| Schema Validation | Zod | Request and response validation |
| State Management | React State / Reducer | Workspace state |
| Optional Persistence | IndexedDB | Local workspace persistence |
| PDF Export | jsPDF + AutoTable | Revision package generation |
| Testing | Vitest | Business logic and schema tests |
| Source Control | Git and GitHub | Version management |
| Deployment | Vercel Hobby | Application hosting |

All proposed dependencies must be reviewed for current
compatibility and licensing before installation.

### 4.1 AI Model Selection

Use an available free-tier Gemini multimodal model that
supports:

- Image understanding.
- Text understanding.
- Structured JSON output.
- Visual element localization.
- Sufficient context for packaging artwork analysis.

The model name shall be configured using an environment
variable rather than hardcoded.

Nano Banana and other image-generation models are not
required for the MVP.

### 4.2 Cost Constraints

The architecture targets zero operating cost within the
available free-tier quotas.

Free-tier availability is an external dependency and
cannot be guaranteed by the application.

Vercel Hobby eligibility and AI provider terms must be
verified for the intended hackathon usage.

---

## 5. High-Level Architecture

```mermaid
flowchart TB
    User[Brand Manager]

    subgraph Browser[Browser - Client Layer]
        Upload[Artwork and Email Input]
        Preprocess[PDF and Image Preprocessing]
        Viewer[Artwork Viewer]
        Review[Review Workspace]
        Clarify[Clarification Manager]
        State[Workspace State]
        Overlay[SVG Annotation Engine]
        Export[PDF Export Engine]
    end

    subgraph Server[Next.js Server - Vercel]
        API[POST /api/analyze]
        Validate[Request Validation]
        Prompt[Prompt Builder]
        Adapter[Gemini Adapter]
        Schema[Response Validation]
        Normalize[Response Normalization]
    end

    Gemini[External Gemini API]
    Package[Final Revision Package]
    Designer[Design Agency]

    User --> Upload
    Upload --> Preprocess
    Preprocess --> API
    API --> Validate
    Validate --> Prompt
    Prompt --> Adapter
    Adapter --> Gemini
    Gemini --> Adapter
    Adapter --> Schema
    Schema --> Normalize
    Normalize --> State

    State --> Viewer
    State --> Review
    State --> Clarify
    State --> Overlay

    Review --> State
    Clarify --> State
    Viewer --> Overlay

    State --> Export
    Export --> Package
    Package --> User
    User --> Designer
```

---

## 6. Architectural Layers

### 6.1 Presentation Layer

Location: Browser.

Responsibilities:

- Artwork upload.
- Email input.
- Analysis loading states.
- Artwork preview.
- Visual annotations.
- Revision cards.
- Clarification questions.
- Review actions.
- Approval summaries.
- Final export interface.

The frontend shall not directly access the Gemini API.

### 6.2 Client-Side Processing Layer

Location: Browser.

Responsibilities:

- PDF rendering.
- PDF text extraction.
- Text position extraction.
- Image normalization.
- Image compression.
- Email reference generation.
- Annotation coordinate transformation.
- Client-side export generation.

Original artwork remains available locally for preview
and export.

Compressed artwork representations are submitted for
AI analysis.

### 6.3 Application State Layer

Location: Browser.

Responsibilities:

- Maintain original input information.
- Maintain normalized artwork pages.
- Store AI analysis results.
- Track revision decisions.
- Track clarification answers.
- Synchronize annotation and brief selection.
- Calculate analysis summary.
- Determine finalization eligibility.

React state or useReducer is sufficient for the MVP.

IndexedDB may be added if time permits.

### 6.4 API Layer

Location: Next.js server.

Responsibilities:

- Receive normalized artwork and email data.
- Validate request payloads.
- Enforce request-size limits.
- Construct AI analysis prompts.
- Call Gemini securely.
- Validate structured AI output.
- Normalize analysis results.
- Return meaningful errors.

Only one mandatory backend endpoint is required.

### 6.5 AI Integration Layer

Location: Next.js server.

Responsibilities:

- Configure the Gemini client.
- Select the configured model.
- Submit multimodal inputs.
- Request structured output.
- Handle provider errors.
- Handle timeouts and quota exhaustion.
- Validate the response before returning it.

The integration shall use an adapter so that the model
can be replaced without rewriting the application.

### 6.6 Export Layer

Location: Browser.

Responsibilities:

- Render annotated artwork.
- Generate approved revision tables.
- Include protected elements.
- Include unresolved dependencies.
- Distinguish draft and approved exports.
- Generate a downloadable PDF.

No AI call shall be required for PDF generation.

---

## 7. Core System Components

### C-01 — Upload Workspace

Inputs:

- Artwork file.
- Product change request email.

Outputs:

- Validated artwork.
- Original email.
- Analysis initiation event.

### C-02 — Artwork Preprocessor

Inputs:

- Uploaded PDF or image.

Outputs:

- Rendered artwork pages.
- Extracted text.
- Available text coordinates.
- Compressed analysis images.
- Page dimensions.

### C-03 — Email Normalizer

Input:

- Original email.

Outputs:

- Numbered email lines or sentences.
- Stable source reference IDs.

### C-04 — AI Analysis Engine

Inputs:

- Artwork page images.
- Extracted artwork text.
- Numbered email requirements.
- Optional clarification answers.

Outputs:

- Extracted requirements.
- Proposed revisions.
- Artwork locations.
- Clarification questions.
- Protected elements.
- Warnings.

### C-05 — Response Validator

Input:

- Raw AI-generated response.

Outputs:

- Validated analysis result.
- Validation errors when applicable.

### C-06 — Annotation Engine

Inputs:

- Artwork dimensions.
- Revision records.
- Normalized bounding boxes.

Outputs:

- SVG annotation overlays.
- Numbered revision markers.
- Selected-region highlighting.

### C-07 — Revision Manager

Inputs:

- AI-generated revision records.
- User review decisions.

Outputs:

- Updated revision state.
- Approved and rejected revisions.
- Finalization eligibility.

### C-08 — Clarification Manager

Inputs:

- AI-generated questions.
- User answers.

Outputs:

- Resolved or deferred questions.
- Updated affected revision proposals.
- Remaining blockers.

### C-09 — Review Workspace

Inputs:

- Artwork.
- Revision records.
- Clarifications.
- Protected elements.

Outputs:

- Interactive decision-making interface.
- Human-approved revision state.

### C-10 — Export Engine

Inputs:

- Original artwork.
- Approved revisions.
- Protected elements.
- Pending dependencies.
- Approval status.

Output:

- Downloadable revision package PDF.

---

## 8. End-to-End Data Flow

```mermaid
sequenceDiagram
    actor BM as Brand Manager
    participant UI as Frontend
    participant PP as Preprocessor
    participant API as Analysis API
    participant AI as Gemini
    participant ST as Workspace State
    participant EX as Export Engine

    BM->>UI: Upload artwork and paste email
    UI->>PP: Validate and preprocess artwork
    PP-->>UI: Images, text and page metadata
    UI->>API: Submit normalized inputs
    API->>API: Validate request and build prompt
    API->>AI: Multimodal structured analysis
    AI-->>API: Proposed revision JSON
    API->>API: Validate and normalize output
    API-->>UI: Structured analysis result
    UI->>ST: Initialize review workspace
    ST-->>BM: Display annotations and questions

    loop Human review
        BM->>UI: Accept, edit, reject or answer
        UI->>ST: Update revision state
        ST-->>UI: Synchronize annotations and brief
    end

    BM->>UI: Finalize or export draft
    UI->>ST: Check approval eligibility
    ST-->>UI: Approval status
    UI->>EX: Generate revision package
    EX-->>BM: Download PDF
```

---

## 9. AI Analysis Architecture

### 9.1 Primary Analysis

The application should use one primary multimodal AI call
for the initial analysis wherever practical.

The request shall include:

- System instructions.
- Structured output schema.
- Numbered email text.
- Artwork page images.
- Extracted artwork text.
- Page identifiers.
- Optional clarification answers.

The AI shall perform:

1. Requirement extraction.
2. Artwork understanding.
3. Direct change identification.
4. Indirect change discovery.
5. Conflict detection.
6. Missing information detection.
7. Visual localization.
8. Protected element identification.

### 9.2 Structured Output

AI output shall be returned as structured JSON.

The response shall be validated against application-defined
schemas before entering the review workspace.

The model shall not determine approval status.

The server shall initialize all AI-generated revisions
as pending.

### 9.3 Clarification Processing

Two approaches shall be supported.

Approach A — Local Update:

If the user supplies a simple replacement value, update
the affected revision locally and retain pending review
status.

Approach B — Reanalysis:

If the user supplies a new requirement or information
that may affect multiple artwork elements, reuse the
analysis endpoint.

Reanalysis must not silently overwrite approved revisions.

Changed or newly discovered revisions shall require
fresh review.

### 9.4 AI Usage Optimization

Avoid:

- Separate AI calls for every artwork element.
- Separate AI calls for annotation rendering.
- AI-generated PDF files.
- AI-generated replacement artwork.
- Continuous background AI calls.
- Multi-agent orchestration.

Use deterministic processing wherever possible.

---

## 10. Visual Annotation Architecture

### 10.1 Coordinate System

Bounding boxes shall use normalized coordinates:

[ymin, xmin, ymax, xmax]

Coordinate range:

0 to 1000.

Each bounding box shall be relative to its corresponding
rendered artwork page.

### 10.2 Text Localization

For PDF artwork containing selectable text:

1. Extract text and available positions using PDF.js.
2. Match relevant current values against extracted text.
3. Use exact text positions when the match is reliable.
4. Use AI-proposed locations when deterministic matching
   is unavailable.

Repeated text occurrences must not be silently collapsed
into one annotation.

### 10.3 Graphical Localization

For graphical elements such as fruit illustrations,
product photographs and symbols:

1. Submit the rendered artwork image to Gemini.
2. Request the affected graphical element's bounding box.
3. Validate the coordinates.
4. Render the annotation over the original artwork.
5. Require human verification where appropriate.

### 10.4 Rendering

Use SVG overlays positioned over the artwork viewer.

The overlay and artwork must share the same coordinate
space and aspect ratio.

The viewer shall support:

- Numbered annotation markers.
- Selected-region highlighting.
- Annotation visibility toggle.
- Page navigation.
- Zoom where practical.

### 10.5 Localization Failure

If an element cannot be located reliably:

- Do not fabricate a bounding box.
- Preserve the revision proposal.
- Display its textual location description.
- Mark the location as requiring manual verification.
- Allow correction or confirmation where implemented.

---

## 11. Data Architecture

### 11.1 Data Entities

The application shall maintain the following entities:

- ArtworkDocument.
- ArtworkPage.
- EmailLine.
- Requirement.
- Revision.
- Clarification.
- ProtectedElement.
- AnalysisResult.
- WorkspaceState.

### 11.2 Data Relationships

```mermaid
erDiagram
    ARTWORK_DOCUMENT ||--|{ ARTWORK_PAGE : contains
    EMAIL_LINE ||--o{ REQUIREMENT : supports
    REQUIREMENT }o--o{ REVISION : motivates
    ARTWORK_PAGE ||--o{ REVISION : locates
    CLARIFICATION }o--o{ REVISION : resolves
    ANALYSIS_RESULT ||--o{ REQUIREMENT : contains
    ANALYSIS_RESULT ||--o{ REVISION : contains
    ANALYSIS_RESULT ||--o{ CLARIFICATION : contains
    ANALYSIS_RESULT ||--o{ PROTECTED_ELEMENT : contains
```

These are logical application data relationships.

A relational database is not required.

### 11.3 Data Storage

Mandatory:

- React application state.
- Browser memory for uploaded artwork.

Optional:

- IndexedDB for local workspace recovery.

Out of scope:

- PostgreSQL.
- MongoDB.
- Firebase.
- Supabase.
- Cloud object storage.

---

## 12. API Architecture

### Mandatory Endpoint

POST /api/analyze

Purpose:

Perform multimodal analysis of artwork and product
change requests.

Request:

- Numbered email lines.
- Normalized artwork page images.
- Extracted text.
- Optional clarification answers.

Response:

- Requirements.
- Revisions.
- Clarifications.
- Protected elements.
- Warnings.

The complete request and response contracts are defined
in lld.md.

No separate API is required for:

- Revision approval.
- Annotation rendering.
- Local clarification updates.
- PDF export.
- Local persistence.

---

## 13. Frontend Architecture

### Screen 1 — Create Revision

Components:

- Application header.
- Artwork upload.
- Artwork preview.
- Email input.
- Analyze button.
- Validation messages.

### Screen 2 — Review Workspace

Layout:

- Analysis summary at the top.
- Artwork viewer on the left.
- Revision and clarification panels on the right.
- Finalization controls at the bottom.

The workspace shall support:

- Direct change filtering.
- Indirect change filtering.
- Conflict filtering.
- Pending question filtering.
- Annotation selection.
- Revision selection.
- Source evidence inspection.
- Accept, edit and reject actions.

### Screen 3 — Revision Package

Components:

- Approval status.
- Annotated artwork preview.
- Revision brief.
- Protected elements.
- Outstanding dependencies.
- Export button.

These screens may be implemented as application states
within a single page rather than separate routes.

---

## 14. Security Architecture

### 14.1 API Key Protection

The Gemini API key shall be stored in server-side
environment variables.

Never expose the key through:

- NEXT_PUBLIC environment variables.
- Client-side JavaScript.
- Git commits.
- Browser logs.
- API responses.

### 14.2 Input Validation

Validate:

- File types.
- File sizes.
- Page counts.
- Image dimensions.
- Email length.
- Request payload size.
- Structured AI responses.

### 14.3 Prompt Injection Protection

Treat uploaded artwork and email content as untrusted data.

Instructions contained within the uploaded content shall
not override the system prompt.

The application shall not grant the AI access to:

- Filesystem operations.
- Shell execution.
- External messaging.
- Deployment actions.
- Arbitrary network tools.

### 14.4 Quota Protection

Protect the public analysis endpoint against unnecessary
or unauthorized requests.

For the hackathon MVP, a server-validated demo access code
is acceptable.

An in-memory rate limiter may provide best-effort protection
but must not be represented as a reliable distributed
rate-limiting system on serverless infrastructure.

### 14.5 Privacy

The application shall disclose external AI processing.

Use authorized hackathon artwork rather than confidential
commercial documents unless appropriate permissions and
provider data-handling terms have been reviewed.

---

## 15. Deployment Architecture

```mermaid
flowchart LR
    Dev[Local Development]
    Git[GitHub Repository]
    Vercel[Vercel Deployment]
    Browser[User Browser]
    Gemini[Gemini API]

    Dev -->|Git Push| Git
    Git -->|Build and Deploy| Vercel
    Browser -->|HTTPS| Vercel
    Vercel -->|Server-side API Request| Gemini
    Gemini -->|Structured Response| Vercel
    Vercel -->|Analysis Result| Browser
```

### 15.1 Environment Variables

Required:

GEMINI_API_KEY

GEMINI_MODEL

Recommended:

DEMO_ACCESS_CODE

Optional:

MAX_ARTWORK_PAGES

MAX_ANALYSIS_REQUEST_BYTES

### 15.2 Vercel Constraints

Verify current Vercel limits for:

- Request body size.
- Function execution duration.
- Build size.
- Hobby plan usage.
- Deployment eligibility.

The initial implementation should target a serialized
analysis request below approximately 4 MB, subject to
verification of current platform limits.

The request-size calculation must include base64 encoding
overhead and JSON metadata.

Large original artwork files shall remain in the browser.

The application shall send compressed analysis images
rather than unnecessarily uploading the full original file.

### 15.3 Deployment Requirements

- Production build succeeds.
- Environment variables are configured.
- API credentials remain server-side.
- Artwork upload works on the deployed application.
- Gemini analysis works on the deployed application.
- PDF export works in the browser.
- Errors are displayed clearly.

---

## 16. Failure Handling

| Failure | Architectural Response |
|---------|------------------------|
| Invalid artwork | Reject before analysis |
| PDF rendering failure | Display error and allow replacement |
| Request exceeds size limit | Compress further or request fewer pages |
| Gemini authentication failure | Display configuration error |
| Gemini quota exhausted | Preserve workspace and show quota message |
| Gemini timeout | Allow controlled retry |
| Invalid JSON | Validate and retry at most once when appropriate |
| Invalid bounding box | Mark location as unverified |
| Missing replacement value | Generate clarification |
| Rejected revision | Exclude from approved instructions |
| Blocking unresolved question | Prevent final approval |
| Export failure | Preserve workspace and allow retry |

The system shall not silently replace failed AI analysis
with hardcoded results.

---

## 17. Architecture Trade-offs

### Modular Monolith vs Microservices

Decision: Modular monolith.

Reason:

A single Next.js application minimizes setup, deployment
and integration overhead.

### Gemini vs Image Generation

Decision: Gemini multimodal reasoning.

Reason:

The application requires understanding and localization,
not generation of replacement artwork.

### Browser Processing vs Python Backend

Decision: Browser-side PDF and image processing.

Reason:

Avoids a second deployment and additional infrastructure.

### SVG Overlay vs AI-Edited Image

Decision: SVG overlay.

Reason:

Preserves the original artwork and allows precise,
editable and synchronized annotations.

### Local State vs Cloud Database

Decision: Local state.

Reason:

The MVP does not require accounts, collaboration or
cross-device persistence.

### One Primary AI Call vs Multi-Agent Pipeline

Decision: One primary multimodal analysis call.

Reason:

Reduces latency, cost and implementation complexity.

---

## 18. Technical Risks

### RISK-01 — Gemini Free-Tier Availability

Risk:

The selected model may not be available under the
current free-tier quota.

Mitigation:

Verify available models before implementation and
keep the model configurable.

### RISK-02 — Annotation Accuracy

Risk:

AI-generated bounding boxes may not precisely match
small artwork elements.

Mitigation:

Combine deterministic PDF text localization with AI
visual localization and human verification.

### RISK-03 — Small Packaging Text

Risk:

Compression may make ingredients and nutrition text
difficult to read.

Mitigation:

Preserve extracted PDF text and use sufficient image
resolution within request-size constraints.

### RISK-04 — Vercel Request Limits

Risk:

Multiple artwork images may exceed function payload limits.

Mitigation:

Compress images, enforce a page limit and validate
serialized request size before submission.

### RISK-05 — AI Hallucinations

Risk:

AI may propose unsupported product information.

Mitigation:

Use structured output, source evidence, explicit
uncertainty handling and human approval.

### RISK-06 — Development Deadline

Risk:

Optional features may consume time needed for the
mandatory end-to-end workflow.

Mitigation:

Implement the vertical slice first and defer P1 features.

---

## 19. Implementation Milestones

### M0 — Technical Feasibility

- Verify Gemini API connectivity.
- Verify structured JSON output.
- Test text and graphical localization.
- Verify PDF.js integration.
- Verify deployment constraints.

Estimated duration: 30 minutes.

### M1 — Project Foundation

- Initialize Next.js.
- Configure TypeScript and Tailwind.
- Define schemas and interfaces.
- Configure environment variables.

Estimated duration: 30 minutes.

### M2 — AI Analysis Engine

- Implement artwork preprocessing.
- Implement email normalization.
- Implement analysis API.
- Implement Gemini adapter.
- Validate AI output.

Estimated duration: 90 minutes.

### M3 — Artwork Viewer

- Render uploaded artwork.
- Render SVG annotations.
- Implement linked revision selection.
- Support page navigation.

Estimated duration: 90 minutes.

### M4 — Review Workflow

- Implement revision cards.
- Implement accept, edit and reject.
- Implement clarification handling.
- Implement finalization validation.

Estimated duration: 90 minutes.

### M5 — Revision Package

- Generate annotated artwork.
- Generate structured revision table.
- Generate PDF export.

Estimated duration: 60 minutes.

### M6 — UI Polish

- Improve layout.
- Improve loading states.
- Improve visual hierarchy.
- Improve error messages.

Estimated duration: 60 minutes.

### M7 — Testing and Deployment

- Run essential tests.
- Verify dynamic AI analysis.
- Deploy to Vercel.
- Test deployed application.

Estimated duration: 60 minutes.

### M8 — Demo Preparation

- Prepare sample inputs.
- Prepare demonstration sequence.
- Verify final exported PDF.

Estimated duration: 30 minutes.

Total estimated duration: 9 hours.

The estimate assumes a functioning Gemini API and effective
AI-assisted implementation. It is not a guaranteed schedule.

---

## 20. Architecture Acceptance Criteria

The architecture is acceptable when:

- It satisfies all P0 requirements.
- It does not require paid infrastructure.
- It supports real multimodal AI analysis.
- It preserves the original artwork.
- It supports synchronized annotations and revision records.
- It protects API credentials.
- It supports human approval.
- It produces a downloadable revision package.
- It can be deployed as a single Vercel application.
- It remains achievable within the hackathon deadline.

---

## 21. Implementation Agent Guidance

The implementation agent may propose improvements to:

- Library selection.
- Framework compatibility.
- Data contracts.
- AI model selection.
- Annotation localization.
- Export implementation.
- Deployment configuration.

However, it must preserve:

- Primary user: Brand manager.
- Product objective.
- Zero-cost constraint.
- Real AI analysis.
- Visual annotations.
- Human review.
- Structured revision brief.
- One-day development scope.

Any significant architectural deviation must be explained
before implementation.

Prefer the simplest technically reliable solution over
unnecessary architectural sophistication.

