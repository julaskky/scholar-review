
# ScholarReview

### AI-Powered Academic Research Proposal Review Platform

**ScholarReview** is a local-first, AI-powered academic proposal review platform designed to help university lecturers, academic supervisors, research reviewers, and research institutions streamline the evaluation of postgraduate research proposals.

The platform combines Large Language Models (LLMs), structured assessment rubrics, document processing, and evidence-based academic analysis to support a more consistent and efficient proposal review process.

Built with **React, FastAPI, Python, and Ollama**, ScholarReview provides a private AI-assisted workspace for reviewing research proposals while keeping human academic reviewers in control of final evaluation decisions.

---

## Table of Contents

- [Overview](#overview)
- [Why ScholarReview?](#why-scholarreview)
- [Core Features](#core-features)
- [How It Works](#how-it-works)
- [Application Architecture](#application-architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [System Requirements](#system-requirements)
- [Installation and Setup](#installation-and-setup)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Application API](#application-api)
- [AI Integration](#ai-integration)
- [Security and Privacy](#security-and-privacy)
- [Development Roadmap](#development-roadmap)
- [Future Enhancements](#future-enhancements)
- [Contributing](#contributing)
- [License](#license)
- [Author](#author)

---

## Overview

Academic research proposal evaluation is an important part of postgraduate education and research quality assurance.

However, reviewing research proposals against institutional assessment templates can be time-consuming. Reviewers must examine multiple sections, interpret assessment criteria, identify methodological weaknesses, evaluate research contributions, and provide constructive feedback.

ScholarReview aims to simplify this process through an AI-assisted academic review workflow.

The application allows reviewers to upload:

1. A student's research proposal.
2. An institutional or departmental reviewer assessment template.

The platform processes the uploaded documents, extracts the assessment structure, analyzes the proposal, and prepares the foundation for structured, criterion-level academic evaluation.

Rather than replacing academic judgment, ScholarReview acts as an intelligent assistant that helps reviewers organize evidence, identify weaknesses, and produce more consistent assessments.

### Project Vision

To develop an intelligent academic review environment that makes research proposal assessment more efficient, transparent, structured, and evidence-based.

---

## Why ScholarReview?

Traditional research proposal review involves several repetitive activities:

- Reading and interpreting institutional assessment templates.
- Identifying mandatory information and assessment requirements.
- Extracting relevant information from lengthy proposals.
- Checking whether research objectives align with research questions.
- Evaluating research design and methodology.
- Identifying missing sections and unresolved information.
- Preparing structured reviewer comments.
- Completing institutional review documents.

ScholarReview is being developed to support these activities through document intelligence and locally executed AI models.

### Key Design Principles

**1. Human-in-the-loop evaluation**

AI-generated observations are intended to support reviewers, not replace their professional judgment.

**2. Evidence-based analysis**

The system is designed to distinguish information explicitly present in a proposal from information that is missing or cannot be verified.

**3. Local-first AI processing**

The application integrates with Ollama to support locally hosted language models and reduce dependence on external AI services.

**4. Institutional rubric awareness**

The review workflow is built around the actual assessment templates used by academic departments and institutions.

**5. Modular architecture**

The application is structured to support additional review capabilities without requiring a complete redesign.

---

## Core Features

### 1. User Authentication

ScholarReview includes an authentication foundation for managing access to the academic review workspace.

Current capabilities include:

- User registration.
- User login.
- Session-based authentication.
- Protected application routes.
- CSRF protection.
- User-specific document access.

### 2. Secure Document Management

Users can upload and manage research proposals and reviewer templates.

Supported document formats:

- PDF
- DOCX

Current capabilities include:

- Proposal document uploads.
- Reviewer template uploads.
- Document text extraction.
- Document metadata management.
- File size validation.
- Document download.
- Document deletion.
- User-specific document ownership.

Uploaded documents are stored locally by the backend.

### 3. AI-Powered Rubric Intelligence

Rubric Intelligence interprets institutional reviewer templates and converts their assessment structures into machine-readable information.

The system uses the local language model to identify:

- Reviewer template title.
- Student information fields.
- Reviewer information fields.
- Assessment criteria.
- Mandatory requirements.
- Criterion descriptions.
- Expected response types.
- Comment requirements.

The extracted information is stored as structured JSON and can be retrieved for subsequent proposal assessment.

This feature establishes the institutional assessment structure that informs later review stages.

### 4. Research Proposal Analysis

The Proposal Analysis module examines the academic and structural components of an uploaded research proposal.

It is designed to identify and organize information relating to:

- Research title.
- Abstract.
- Background and context.
- Research problem.
- Research gap.
- Research aim.
- Research objectives.
- Research questions.
- Research hypotheses.
- Literature review.
- Research design.
- Research methodology.
- Study population or research data.
- Data collection methods.
- Proposed analytical methods.
- Evaluation strategies.
- Ethical considerations.
- Expected contributions.
- Expected research outputs.
- Academic strengths.
- Potential weaknesses.
- Missing sections.
- Unresolved information.
- References and citation observations.

The analysis provides a structured understanding of the proposal before detailed criterion-level assessment.

Importantly, this stage focuses on extracting and analyzing proposal content rather than automatically assigning final institutional assessment decisions.

### 5. Criterion-Level Academic Review

Planned functionality includes evaluating each extracted rubric criterion against evidence identified in the student's proposal.

The intended workflow will support:

- Criterion-by-criterion assessment.
- YES/NO decisions where required by the rubric.
- Evidence-based reviewer comments.
- Identification of unmet requirements.
- Detection of insufficient information.
- Structured academic recommendations.

### 6. Original Template Completion

A further development stage will support populating the original institutional reviewer template with the completed assessment.

The objective is to preserve the original template's structure and formatting while inserting the relevant review information.

### 7. Review Workspace and Export

Future workspace capabilities will allow reviewers to:

- Inspect AI-generated observations.
- Edit assessment decisions.
- Modify reviewer comments.
- Confirm missing information.
- Review the completed assessment.
- Download the completed institutional review document.
- Access previous proposal assessments.

---

## How It Works

ScholarReview follows a modular academic review pipeline.

```mermaid
flowchart TD
    A[User Authentication] --> B[Upload Research Proposal]
    A --> C[Upload Reviewer Template]

    B --> D[Document Processing]
    C --> E[Rubric Intelligence]

    D --> F[Proposal Analysis]
    E --> G[Structured Assessment Criteria]

    F --> H[Criterion-Level Academic Review]
    G --> H

    H --> I[Human Reviewer Verification]
    I --> J[Complete Original Review Template]
    J --> K[Download Completed Assessment]
```

### Current Development Workflow

The implemented foundation covers:

1. User authentication.
2. Document uploads and management.
3. Document text extraction.
4. AI-powered rubric analysis.
5. Structured research proposal analysis.

The subsequent stages will build on these components.

---

## Application Architecture

ScholarReview uses a frontend/backend architecture.

### Frontend

The frontend is developed using React and Vite.

Responsibilities include:

- User authentication interfaces.
- Dashboard navigation.
- Document upload and management.
- Rubric selection and analysis.
- Proposal analysis workspace.
- Presentation of structured AI-generated results.

### Backend

The backend is developed using FastAPI and Python.

Responsibilities include:

- Authentication and session management.
- API request handling.
- Document processing.
- Database operations.
- Rubric extraction and management.
- Proposal analysis orchestration.
- Communication with Ollama.

### AI Processing Layer

Ollama provides access to locally hosted language models.

The current development configuration uses:

`llama3.1:8b`

### Database Layer

SQLAlchemy provides database interaction and ORM functionality.

The current local development configuration uses SQLite.

### Architecture Diagram

```mermaid
flowchart TB
    U[Academic Reviewer]

    subgraph Frontend
        R[React Application]
        V[Vite Development Server]
    end

    subgraph Backend
        F[FastAPI]
        AUTH[Authentication]
        DOC[Document Management]
        RUB[Rubric Intelligence]
        PROP[Proposal Analysis]
    end

    subgraph Processing
        PDF[PDF and DOCX Extraction]
        AI[Ollama Local LLM]
    end

    subgraph Storage
        DB[(SQLite Database)]
        FS[Local Document Storage]
    end

    U --> R
    R --> V
    V --> F

    F --> AUTH
    F --> DOC
    F --> RUB
    F --> PROP

    DOC --> PDF
    RUB --> AI
    PROP --> AI

    AUTH --> DB
    DOC --> DB
    DOC --> FS
    RUB --> DB
    PROP --> DB
```

---

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React |
| Frontend tooling | Vite |
| Programming language | JavaScript |
| Backend framework | FastAPI |
| Backend language | Python |
| API architecture | REST |
| Database | SQLite |
| ORM | SQLAlchemy |
| Data validation | Pydantic |
| AI model runtime | Ollama |
| Current AI model | Llama 3.1 8B |
| Document processing | PyMuPDF |
| Word document processing | python-docx |
| Authentication | Session-based authentication |
| Styling | CSS |

---

## Project Structure

```text
scholar-review/
│
├── backend/
│   │
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth.py
│   │   │   ├── documents.py
│   │   │   ├── rubrics.py
│   │   │   └── proposal_analyses.py
│   │   │
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── dependencies.py
│   │   │   └── security.py
│   │   │
│   │   ├── db/
│   │   │   ├── database.py
│   │   │   └── models.py
│   │   │
│   │   ├── schemas/
│   │   │   ├── auth.py
│   │   │   ├── documents.py
│   │   │   ├── rubrics.py
│   │   │   └── proposal_analysis.py
│   │   │
│   │   ├── services/
│   │   │   ├── document_service.py
│   │   │   ├── ollama_service.py
│   │   │   └── proposal_analysis_service.py
│   │   │
│   │   └── main.py
│   │
│   ├── storage/
│   │   ├── proposals/
│   │   ├── templates/
│   │   └── generated_reviews/
│   │
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   │
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

---

## System Requirements

Before installing ScholarReview, ensure that the following software is available:

- Python 3.11 or later.
- Node.js and npm.
- Git.
- Ollama.
- Sufficient disk space for document storage and AI models.

A computer with sufficient RAM is recommended for running local language models. Actual performance depends on the model, available memory, hardware acceleration, and proposal length.

---

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/julaskky/scholar-review.git
```

Navigate into the project:

```bash
cd scholar-review
```

### 2. Backend Installation

Navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv .venv
```

Activate the environment on Windows:

```powershell
.venv\Scripts\activate
```

On Linux or macOS:

```bash
source .venv/bin/activate
```

Install the dependencies:

```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a `.env` file inside the backend directory.

Use `.env.example` as the configuration reference:

```powershell
Copy-Item .env.example .env
```

Edit the `.env` file to configure the application.

See [Environment Configuration](#environment-configuration).

### 4. Install Ollama

Download and install Ollama:

https://ollama.com/

Pull the current development model:

```bash
ollama pull llama3.1:8b
```

Verify the model:

```bash
ollama list
```

Ensure the Ollama service is running before using AI-powered functionality.

### 5. Frontend Installation

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install the Node.js dependencies:

```bash
npm install
```

---

## Environment Configuration

The backend uses environment variables for application configuration.

The following is an illustrative configuration. Check `backend/.env.example` for the exact variable names required by the current application version.

```env
APP_NAME=ScholarReview
ENVIRONMENT=development

DATABASE_URL=sqlite:///./scholar_review.db

FRONTEND_ORIGIN=http://localhost:5173

OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.1:8b
OLLAMA_TIMEOUT_SECONDS=600
```

Important:

- Keep the actual `.env` file private.
- Do not commit passwords, secret keys, or production credentials.
- Use `.env.example` to document configuration variables without exposing secrets.

---

## Running the Application

### 1. Start Ollama

Ensure Ollama is running and the configured model is available.

```bash
ollama list
```

### 2. Start the Backend

From the backend directory:

```bash
.venv\Scripts\activate
```

Run FastAPI:

```bash
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The backend will be available at:

http://127.0.0.1:8000

Application health endpoint:

http://127.0.0.1:8000/api/health

### 3. Start the Frontend

Open another terminal:

```bash
cd frontend
```

Run:

```bash
npm run dev
```

The frontend will be available at:

http://localhost:5173

### 4. Access ScholarReview

Open your browser:

http://localhost:5173

Register an account or log in to access the academic review workspace.

---

## Application API

The backend exposes REST API endpoints through FastAPI.

Interactive API documentation is available during local development at:

http://127.0.0.1:8000/docs

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Application health |
| GET | `/api/auth/csrf` | Initialise CSRF session |
| Authentication routes | `/api/auth/...` | Registration and session management |

### Document Management

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/documents` | Upload a document |
| GET | `/api/documents` | Retrieve documents |
| GET | `/api/documents/{id}` | Retrieve document details |
| GET | `/api/documents/{id}/download` | Download a document |
| DELETE | `/api/documents/{id}` | Delete a document |

### Rubric Intelligence

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/rubrics/analyze/{template_document_id}` | Analyze a reviewer template |
| GET | `/api/rubrics` | Retrieve available rubrics |
| GET | `/api/rubrics/{rubric_id}` | Retrieve a specific rubric |

### Proposal Analysis

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/proposal-analyses/analyze/{proposal_document_id}` | Analyze a research proposal |
| GET | `/api/proposal-analyses` | Retrieve proposal analyses |
| GET | `/api/proposal-analyses/{analysis_id}` | Retrieve a specific analysis |

All protected endpoints require an authenticated session and the appropriate security protections.

---

## AI Integration

ScholarReview integrates with Ollama to support local execution of large language models.

The current development model is:

**Llama 3.1 8B**

Ollama provides the local inference service through which the backend submits structured academic analysis requests.

### AI Processing Responsibilities

The AI service supports:

- Reviewer template interpretation.
- Assessment criterion extraction.
- Mandatory requirement identification.
- Research proposal analysis.
- Academic section identification.
- Identification of potential research weaknesses.
- Structured JSON generation.

### Why Local AI?

Local model execution offers several advantages:

- Greater control over document processing.
- Reduced dependence on third-party AI APIs.
- More control over data handling.
- No per-request external AI API charges.
- Flexibility to experiment with different language models.

Local execution does not automatically guarantee privacy or security. Deployment environments must still protect uploaded documents, credentials, databases, and access to the local AI service.

---

## Security and Privacy

ScholarReview is designed with document privacy and secure access as important considerations.

Current security-related capabilities include:

- User authentication.
- Protected application routes.
- CSRF protection for state-changing requests.
- User-specific document ownership.
- Document upload validation.
- Local document storage.
- Environment-based configuration.
- Separation of application logic into modular backend services.

### Important Privacy Considerations

Research proposals may contain unpublished research, personal information, confidential institutional material, or sensitive datasets.

Users should ensure that they have appropriate authorization to process uploaded documents.

Before production deployment, additional security measures should include:

- HTTPS.
- Secure production session cookies.
- Strong secret-key management.
- Database backup and recovery.
- Storage access restrictions.
- Audit logging.
- Retention and deletion policies.
- Production-grade authentication and authorization testing.

---

## Development Roadmap

ScholarReview is under active development.

The development roadmap is organized into modular features.

| Feature | Description | Status |
|---|---|---|
| Feature 1 | Application foundation and authentication | Implemented |
| Feature 2 | Secure document management | Implemented |
| Feature 3 | AI-powered rubric intelligence | Implemented |
| Feature 4 | Research proposal analysis | Implemented |
| Feature 5 | Criterion-level academic review | Planned |
| Feature 6 | Original reviewer template completion | Planned |
| Feature 7 | Review workspace and downloadable reports | Planned |
| Feature 8 | Review history and administration | Planned |

### Upcoming Research and Engineering Priorities

Future development will focus on:

1. Evidence-grounded criterion-level assessment.
2. Consistent YES/NO and comment generation according to institutional rubrics.
3. Preservation of original reviewer template formatting.
4. Editable reviewer decisions.
5. Export of completed review documents.
6. Improved handling of long research proposals.
7. Better evaluation of AI-generated academic feedback.
8. Support for multiple institutional review templates.

---

## Future Enhancements

Potential future capabilities include:

- DOCX reviewer template completion.
- PDF report generation.
- Advanced literature review assessment.
- Research methodology consistency checks.
- Citation and reference validation.
- Similarity report integration.
- Institutional reviewer profiles.
- Multiple review workflows.
- Review versioning and audit trails.
- Batch proposal processing.
- Support for additional local and hosted language models.

These capabilities are proposed enhancements and are not all currently implemented.

---

## Contributing

Contributions, suggestions, bug reports, and feature requests are welcome.

To contribute:

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Test your changes locally.
5. Submit a pull request describing your contribution.

Example:

```bash
git checkout -b feature/your-feature-name
```

Commit your changes:

```bash
git add .
git commit -m "Add your feature description"
```

Push the branch:

```bash
git push origin feature/your-feature-name
```

---

## License

A formal open-source license has not yet been selected.

Until a license is added to this repository, all rights are reserved by the copyright holder. Please contact the author before redistributing or incorporating this software into another project.

---

## Author

**Dr. Julius Olaniyan**

Researcher | Artificial Intelligence | Machine Learning | Academic Research Systems

GitHub: [@julaskky](https://github.com/julaskky)

Project Repository: [ScholarReview](https://github.com/julaskky/scholar-review)

---

## Acknowledgements

ScholarReview builds on the open-source software ecosystem, including:

- React
- Vite
- FastAPI
- Python
- SQLAlchemy
- Pydantic
- Ollama
- PyMuPDF
- python-docx

---

**ScholarReview — Making academic proposal assessment more structured, intelligent, and evidence-based.**
