# PackManage

### Every change. Precisely in place.

AI-powered packaging artwork revision assistant that transforms everyday product change requests into visually grounded, designer-ready revision briefs.

[![Live Demo](https://img.shields.io/badge/Live_Demo-PackManage-black?style=for-the-badge&logo=vercel)](https://pack-manage-tau.vercel.app/)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-black?style=for-the-badge&logo=github)](https://github.com/Debagithub567/PackManage)

![Next.js](https://img.shields.io/badge/Next.js-black?logo=next.js)
![React](https://img.shields.io/badge/React-20232A?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-4285F4?logo=google&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-black?logo=vercel)

---

## Overview

PackManage bridges the communication gap between product teams, brand managers, and design agencies.

It combines multimodal artificial intelligence with human-in-the-loop verification to interpret product change requests, identify affected packaging artwork elements, resolve uncertainties, and generate actionable revision briefs.

Rather than redesigning packaging automatically, PackManage helps ensure that designers know exactly **what to change, where to change it, why it needs to change, and what must remain untouched.**

## Live Application

- **Website:** [pack-manage-tau.vercel.app](https://pack-manage-tau.vercel.app/)
- **Source Code:** [GitHub Repository](https://github.com/Debagithub567/PackManage)

No installation or API key configuration is required to use the deployed application.

---

## The Problem

Packaging artwork revisions frequently begin with informal emails from product teams.

A seemingly simple request, such as changing the pack weight, replacing an ingredient, or updating marketing copy, can affect multiple elements across the packaging.

Brand managers must manually:

- Interpret product change requests.
- Locate affected artwork elements.
- Identify indirect consequences.
- Detect conflicting or incomplete instructions.
- Communicate precise changes to design agencies.
- Ensure unrelated artwork elements remain unchanged.

This process creates unnecessary communication cycles, overlooked changes, inconsistent instructions, and avoidable rework.

## The Solution

PackManage converts unstructured product change requests into structured, visually grounded artwork revision instructions.

The application takes two primary inputs:

1. Existing packaging artwork.
2. A product change-request email.

Using multimodal AI, it analyzes both inputs together and generates a set of actionable revision recommendations.

Brand managers review these recommendations individually before generating the final designer handoff package.

---

## Key Features

### 1. Multimodal Artwork Analysis

- Analyzes packaging artwork alongside product change requests.
- Supports PDF, PNG, and JPEG artwork.
- Identifies text, graphics, labels, and other relevant artwork elements.
- Supports selected-page analysis for multi-page artwork.

### 2. Intelligent Change Detection

- Extracts explicitly requested modifications.
- Identifies potentially affected secondary elements.
- Detects conflicting instructions.
- Highlights missing information.
- Distinguishes direct changes from indirect dependencies.

### 3. Interactive Artwork Annotations

- Displays numbered markers on affected artwork regions.
- Synchronizes artwork markers with revision instructions.
- Supports zooming, page navigation, and annotation visibility controls.
- Allows human confirmation when AI-generated locations are uncertain.
- Avoids fabricating coordinates for unidentified elements.

### 4. Human-in-the-Loop Review

A focused, single-issue review workflow allows brand managers to:

- Review one recommendation at a time.
- Add optional manager comments.
- Approve valid recommendations.
- Delete irrelevant or incorrect recommendations.
- Confirm artwork locations.
- Resolve missing information and conflicting instructions.

The final brief is generated only after the required review conditions are satisfied.

### 5. Artwork Preservation

PackManage identifies elements that should remain unchanged and communicates preservation instructions to the design agency.

These may include:

- Brand identity.
- Existing illustrations.
- Colour palette.
- Unaffected marketing claims.
- Packaging layout.
- Unrelated product information.

The original uploaded artwork remains unchanged.

### 6. Designer-Ready Handoff

PackManage generates three downloadable PDF deliverables:

| Deliverable | Description |
|---|---|
| Annotated Artwork | Original artwork preview with numbered revision markers |
| Written Revision Brief | Structured instructions for the design agency |
| Combined Designer Package | Annotated artwork and written revision brief in one PDF |

The original uploaded artwork is also available for download.

### 7. Resilient AI Integration

- Server-side Gemini API integration.
- Structured AI response validation.
- Bounded retries with backoff for transient provider failures.
- Shared request cancellation deadline.
- Sanitized error logging.
- Graceful handling of unavailable AI services.

---

## Application Workflow

```mermaid
flowchart TD
    A[Upload Packaging Artwork] --> C[Multimodal AI Analysis]
    B[Enter Product Change Request] --> C

    C --> D[Identify Direct and Indirect Changes]
    D --> E[Locate Affected Artwork Elements]
    E --> F[Generate Revision Recommendations]

    F --> G[Human Review]

    G --> H{Review Decision}
    H -->|Approve| I[Approved Revision]
    H -->|Delete| J[Exclude Revision]
    H -->|Clarification Required| K[Manager Input]

    K --> G
    I --> L{All Issues Resolved?}
    J --> L

    L -->|No| G
    L -->|Yes| M[Generate Designer Brief]

    M --> N[Annotated Artwork]
    M --> O[Written Revision Brief]

    N --> P[Combined Designer Package]
    O --> P
```

---

## System Architecture

PackManage uses a modular architecture that separates artwork processing, AI analysis, human review, validation, and document generation.

```mermaid
flowchart TD
    subgraph Client["Client Application"]
        UI[Next.js and React Interface]
        AP[Artwork Processing]
        WC[Workspace Controller]
        AV[Interactive Artwork Viewer]
        HR[Human Review Interface]
        PDF[PDF Generation]
    end

    subgraph Server["Server-Side API"]
        API[Analysis API Route]
        VAL[Request Validation]
        AI[Gemini Integration]
        NORM[Response Normalization]
    end

    subgraph External["External AI Service"]
        GEM[Google Gemini API]
    end

    UI --> AP
    AP --> WC
    WC --> API

    API --> VAL
    VAL --> AI
    AI --> GEM
    GEM --> AI
    AI --> NORM
    NORM --> WC

    WC --> AV
    WC --> HR
    HR --> WC
    WC --> PDF
```

### Architectural Principles

- Separation of presentation and business logic.
- Shared TypeScript contracts.
- Server-side protection of API credentials.
- Structured and validated AI responses.
- Human approval before final handoff.
- Preservation of original artwork.
- Explicit handling of uncertainty.
- Minimal infrastructure requirements.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | CSS, Tailwind CSS |
| Backend | Next.js API Routes, Node.js |
| AI Model | Google Gemini 3.5 Flash Lite |
| AI SDK | Google Gen AI SDK |
| Schema Validation | Zod |
| Artwork Processing | PDF.js |
| Visual Annotations | SVG |
| State Management | React Hooks and Workspace Controller |
| PDF Generation | jsPDF, AutoTable |
| Testing | Vitest and Browser-Based Testing |
| Version Control | Git, GitHub |
| Deployment | Vercel |

---

## How to Use

### Using the Deployed Application

Visit:

**https://pack-manage-tau.vercel.app/**

1. Open PackManage in your browser.
2. Upload the existing packaging artwork.
3. Paste the product team's change-request email.
4. Click **Analyze artwork**.
5. Review the AI-generated recommendations.
6. Navigate through the numbered artwork markers.
7. Add manager comments where necessary.
8. Approve or delete individual issues.
9. Resolve outstanding clarifications.
10. Click **Generate designer brief**.
11. Download the required PDF deliverables.

No local setup is required.

---

## Example Change Request

The following example can be used with matching Nutty Granola packaging artwork.

> Hi team,
>
> We are updating the Nutty Granola packaging for our next production run.
>
> Please make the following changes:
>
> - Change the product name from "Nutty Granola" to "Almond Crunch Granola".
> - Replace the marketing tagline "Delicious ways to feel better." with "A delicious crunch to start your day."
> - Remove the QR code and its accompanying "Scan me" text.
>
> Please retain the existing ingredients, nutritional information, pack weight, illustrations, badges, colours, and overall layout.
>
> Thanks,
>
> Product Team

PackManage analyzes the email against the uploaded artwork and identifies the corresponding revision instructions and visual locations.

---

## Revision Brief Structure

The generated written brief communicates the following information to the design agency:

| Field | Purpose |
|---|---|
| Issue Number | Connects the instruction to its artwork annotation |
| Element | Identifies the affected artwork component |
| Current Value | Existing content on the artwork |
| New Value | Requested replacement or modification |
| Location | Where the change must be applied |
| Reason | Why the modification is required |
| Source | Original email instruction or manager clarification |
| Manager Comment | Additional approved instructions |

The brief also communicates protected artwork elements and relevant dependencies.

---

## Local Development

### Prerequisites

- Node.js 22 recommended.
- npm.
- Git.
- Google Gemini API key.

### 1. Clone the Repository

```bash
git clone https://github.com/Debagithub567/PackManage.git

cd PackManage
```

### 2. Install Dependencies

```bash
npm ci
```

### 3. Configure Environment Variables

Create a local environment configuration file:

```bash
cp .env.example .env.local
```

Add the following environment variables:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

A Gemini API key can be obtained from:

https://aistudio.google.com/api-keys

Keep API credentials private. Never commit `.env.local` to version control.

### 4. Start the Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### 5. Run a Production Build

```bash
npm run build
npm run start
```

Open:

```text
http://127.0.0.1:3000
```

---

## Deployment

PackManage is deployed using Vercel.

### Deploy Your Own Instance

1. Fork or clone this repository.
2. Import the repository into Vercel.
3. Select the Next.js framework preset.
4. Configure the following environment variables:

| Variable | Value |
|---|---|
| `GEMINI_API_KEY` | Your Gemini API key |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` |

5. Deploy the application.

The frontend and backend API are deployed together through Next.js. A separate backend server or database is not required for the current implementation.

---

## Testing and Validation

PackManage has been tested across the following areas:

- Real Gemini multimodal artwork analysis.
- Structured AI response validation.
- Artwork upload and processing.
- Multi-page artwork handling.
- Numbered annotation synchronization.
- Artwork location confirmation.
- Human review and approval.
- Manager comments.
- Clarification and conflict resolution.
- Revision deletion.
- Finalization conditions.
- Designer brief generation.
- PDF generation and rendering.
- Original artwork preservation.
- Transient AI failure handling.
- Production build verification.

### Live AI Validation

During final reliability testing, three complete Nutty Granola artwork analyses were successfully performed.

| Test | Response Time | Result |
|---|---:|---|
| Test 1 | 14.5 seconds | Passed |
| Test 2 | 7.4 seconds | Passed |
| Test 3 | 7.5 seconds | Passed |
| Average | 9.8 seconds | 3/3 successful |

These results represent a limited set of live validation tests rather than a comprehensive performance benchmark.

---

## Security and Data Handling

- API credentials are stored server-side.
- AI requests and responses are validated.
- Uploaded artwork types and request sizes are checked.
- Original artwork files are preserved.
- AI-generated recommendations require human review.
- Sensitive API credentials are excluded from source control.
- The current application does not require a persistent database.

Artwork and change-request content are transmitted to the configured Gemini API for analysis. Users should avoid uploading confidential materials without appropriate authorization.

---

## What Makes PackManage Different?

| Conventional Workflow | PackManage |
|---|---|
| Manual email interpretation | AI-assisted change extraction |
| Manual artwork inspection | Multimodal artwork analysis |
| Ambiguous instructions | Structured revision recommendations |
| Separate artwork and email references | Synchronized visual annotations |
| Repeated clarification emails | Integrated clarification workflow |
| Manual brief preparation | Automated designer-ready PDF generation |
| Risk of unintended changes | Explicit artwork preservation instructions |

PackManage is not simply an email summarizer or an image generation tool.

Its primary innovation is connecting product change intent with the corresponding visual artwork context, while preserving human decision-making throughout the revision process.

---

## Design Philosophy

### AI Assists. Humans Decide.

AI identifies potential revisions and dependencies, but the brand manager retains final approval authority.

### Precision Over Guesswork

When information or artwork locations cannot be confidently identified, PackManage requests human clarification rather than inventing details.

### Preserve Before Modifying

Elements outside the approved revision scope should remain unchanged.

### Actionable Outputs

The final deliverable is designed for practical use by a design agency, rather than being limited to conversational AI responses.

---

## Current Limitations

PackManage is a functional proof of concept with the following limitations:

- AI-generated recommendations and visual locations require human verification.
- Small or visually complex artwork elements may not always be localized accurately.
- Workspace state is session-based.
- Annotated PDFs use processed artwork previews rather than editable production artwork.
- PDF export has limited font coverage.
- Free-tier Gemini availability and request quotas may affect response times.
- Sustained AI provider outages may exhaust automatic retries.
- The application does not automatically modify production artwork.
- The application does not replace formal regulatory or legal packaging review.

---

## Future Scope

Potential future enhancements include:

- Manual annotation placement and bounding-box editing.
- Artwork version comparison.
- Persistent project history.
- Collaborative brand manager and designer workspaces.
- Multi-provider AI fallback.
- Integration with artwork management platforms.
- Regulatory compliance verification.
- Organization-specific brand guidelines.
- Automated revision tracking.
- Design agency feedback and approval workflows.

---

## Project Links

- **Live Application:** https://pack-manage-tau.vercel.app/
- **GitHub Repository:** https://github.com/Debagithub567/PackManage

## Author

**Debajit Roul**

B.Tech, Industrial Design  
National Institute of Technology, Rourkela

[GitHub](https://github.com/Debagithub567)

---

<div align="center">

### PackManage

**Less guesswork. Better handoffs.**

*Every change. Precisely in place.*

</div>
