import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Download,
  FileText,
  FileUp,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";

import {
  apiRequest,
  analyzeProposal,
  analyzeRubric,
  downloadDocument,
  getProposalAnalyses,
  getRubrics,
  uploadDocument,
} from "../services/api";

import "./DocumentsRubric.css";

const MAX_FILE_SIZE = 25 * 1024 * 1024;

const PDF_MIME = "application/pdf";
const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const DOCUMENT_ACCEPT = `.pdf,.docx,${PDF_MIME},${DOCX_MIME}`;


function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}


function formatDate(value) {
  return new Date(value).toLocaleString();
}


function UploadPanel({
  type,
  title,
  description,
  accept,
  onUploaded,
}) {
  const inputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function submit() {
    if (!file) return;

    setBusy(true);
    setError("");

    try {
      await uploadDocument(file, type);

      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      await onUploaded();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }


  function choose(nextFile) {
    if (!nextFile) return;

    setError("");

    if (nextFile.size > MAX_FILE_SIZE) {
      setError("Maximum file size is 25 MB.");
      return;
    }

    const fileName = nextFile.name.toLowerCase();

    if (!fileName.endsWith(".pdf") && !fileName.endsWith(".docx")) {
      setError("Only PDF and DOCX files are supported.");
      return;
    }

    setFile(nextFile);
  }


  return (
    <section className="upload-card">
      <div className="upload-card-heading">
        <span className="upload-icon">
          <FileUp size={19} />
        </span>

        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
      </div>

      <div
        className={`drop-zone ${dragging ? "drop-zone-active" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          choose(event.dataTransfer.files?.[0]);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={(event) => choose(event.target.files?.[0])}
          hidden
        />

        <UploadCloud size={25} />

        <strong>
          {file ? file.name : "Drag and drop a document here"}
        </strong>

        <span>
          {file
            ? formatBytes(file.size)
            : "or browse your computer · PDF / DOCX"}
        </span>

        <button
          type="button"
          className="text-button"
          onClick={() => inputRef.current?.click()}
        >
          Choose file
        </button>
      </div>

      <div className="upload-bottom">
        <span>PDF or DOCX · Maximum size: 25 MB</span>

        <button
          className="button button-primary button-small"
          onClick={submit}
          disabled={!file || busy}
        >
          {busy ? (
            <>
              <LoaderCircle className="spin" size={15} />
              Uploading…
            </>
          ) : (
            "Upload document"
          )}
        </button>
      </div>

      {error && (
        <div className="inline-error">
          <AlertCircle size={15} />
          {error}
        </div>
      )}
    </section>
  );
}


export default function Documents() {
  const [documents, setDocuments] = useState([]);
  const [rubricsByTemplate, setRubricsByTemplate] = useState({});
  const [proposalAnalyses, setProposalAnalyses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rubricLibraryError, setRubricLibraryError] = useState("");
  const [analysisLibraryError, setAnalysisLibraryError] = useState("");

  const [deleting, setDeleting] = useState(null);
  const [analyzingId, setAnalyzingId] = useState(null);

  const [expandedRubricId, setExpandedRubricId] = useState(null);

  const [selectedProposalId, setSelectedProposalId] = useState("");
  const [selectedRubricId, setSelectedRubricId] = useState("");

  const [proposalAnalyzing, setProposalAnalyzing] = useState(false);
  const [proposalAnalysisError, setProposalAnalysisError] = useState("");
  const [activeProposalAnalysis, setActiveProposalAnalysis] = useState(null);

  const [rubricErrors, setRubricErrors] = useState({});


  async function loadDocuments() {
    setError("");

    try {
      const result = await apiRequest("/documents");
      setDocuments(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }


  async function loadRubrics() {
    setRubricLibraryError("");

    try {
      const result = await getRubrics();

      const indexed = {};

      for (const rubric of result) {
        indexed[rubric.template_document_id] = rubric;
      }

      setRubricsByTemplate(indexed);
    } catch (err) {
      setRubricLibraryError(err.message);
    }
  }


  async function loadProposalAnalyses() {
    setAnalysisLibraryError("");

    try {
      const result = await getProposalAnalyses();
      setProposalAnalyses(result);

      if (result.length > 0) {
        setActiveProposalAnalysis(result[0]);
      }
    } catch (err) {
      setAnalysisLibraryError(err.message);
    }
  }


  async function refreshWorkspace() {
    setLoading(true);

    await Promise.all([
      loadDocuments(),
      loadRubrics(),
      loadProposalAnalyses(),
    ]);
  }


  useEffect(() => {
    loadDocuments();
    loadRubrics();
    loadProposalAnalyses();
  }, []);


  async function refreshAnalysisLibrary() {
    try {
      const result = await getProposalAnalyses();
      setProposalAnalyses(result);

      if (result.length > 0) {
        setActiveProposalAnalysis(result[0]);
      }
    } catch (err) {
      setAnalysisLibraryError(err.message);
    }
  }


  async function removeDocument(doc) {
    if (
      !window.confirm(
        `Delete "${doc.original_filename}"? This permanently removes the stored file.`
      )
    ) {
      return;
    }

    setDeleting(doc.id);
    setError("");

    try {
      await apiRequest(`/documents/${doc.id}`, {
        method: "DELETE",
      });

      setDocuments((current) =>
        current.filter((item) => item.id !== doc.id)
      );

      setRubricsByTemplate((current) => {
        const next = { ...current };
        delete next[doc.id];
        return next;
      });

      setProposalAnalyses((current) =>
        current.filter(
          (analysis) => analysis.proposal_document_id !== doc.id
        )
      );

      if (
        activeProposalAnalysis?.proposal_document_id === doc.id
      ) {
        setActiveProposalAnalysis(null);
      }

      if (String(selectedProposalId) === String(doc.id)) {
        setSelectedProposalId("");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(null);
    }
  }


  async function handleAnalyzeTemplate(doc) {
    setAnalyzingId(doc.id);

    setRubricErrors((current) => ({
      ...current,
      [doc.id]: "",
    }));

    try {
      const result = await analyzeRubric(doc.id);

      setRubricsByTemplate((current) => ({
        ...current,
        [doc.id]: result,
      }));

      setExpandedRubricId(doc.id);

      await loadRubrics();
    } catch (err) {
      setRubricErrors((current) => ({
        ...current,
        [doc.id]: err.message,
      }));

      await loadRubrics();
    } finally {
      setAnalyzingId(null);
    }
  }


  async function handleProposalAnalysis() {
    if (!selectedProposalId || !selectedRubricId) {
      setProposalAnalysisError(
        "Select a student proposal and a completed reviewer rubric first."
      );
      return;
    }

    setProposalAnalyzing(true);
    setProposalAnalysisError("");
    setActiveProposalAnalysis(null);

    try {
      const result = await analyzeProposal(
        Number(selectedProposalId),
        Number(selectedRubricId)
      );

      setActiveProposalAnalysis(result);

      setProposalAnalyses((current) => {
        const filtered = current.filter(
          (item) => item.id !== result.id
        );

        return [result, ...filtered];
      });
    } catch (err) {
      setProposalAnalysisError(err.message);
      await refreshAnalysisLibrary();
    } finally {
      setProposalAnalyzing(false);
    }
  }


  const proposals = documents.filter(
    (doc) => doc.document_type === "proposal"
  );


  const templates = documents.filter(
    (doc) => doc.document_type === "template"
  );


  const completedRubrics = Object.values(rubricsByTemplate).filter(
    (rubric) => rubric.extraction_status === "completed"
  );


  const selectedProposal = proposals.find(
    (doc) => String(doc.id) === String(selectedProposalId)
  );


  const selectedRubric = completedRubrics.find(
    (rubric) => String(rubric.id) === String(selectedRubricId)
  );


  return (
    <div className="documents-page">
      <div className="documents-heading">
        <div>
          <span className="breadcrumb">
            Workspace / Documents
          </span>

          <h1>Document management</h1>

          <p>
            Upload research proposals and institutional reviewer
            templates. Analyze your rubric and proposal directly in
            the workspace.
          </p>
        </div>

        <button
          className="button button-secondary button-small"
          onClick={refreshWorkspace}
          disabled={loading}
        >
          {loading ? (
            <LoaderCircle className="spin" size={15} />
          ) : (
            <RefreshCw size={15} />
          )}
          Refresh
        </button>
      </div>


      <div className="privacy-banner">
        <ShieldCheck size={19} />

        <div>
          <strong>Your documents are private</strong>

          <span>
            Files are stored outside the public web directory and
            are accessible only to your account. Proposal and rubric
            analysis use your configured local Ollama model.
          </span>
        </div>
      </div>


      <div className="upload-grid">
        <UploadPanel
          type="proposal"
          title="Student proposal"
          description="Upload the research proposal to be assessed. PDF and DOCX are supported."
          accept={DOCUMENT_ACCEPT}
          onUploaded={loadDocuments}
        />

        <UploadPanel
          type="template"
          title="Reviewer template"
          description="Upload the original institutional feedback template. PDF and DOCX are supported."
          accept={DOCUMENT_ACCEPT}
          onUploaded={loadDocuments}
        />
      </div>


      {error && (
        <div className="inline-error page-error">
          <AlertCircle size={15} />
          {error}
        </div>
      )}


      {rubricLibraryError && (
        <div className="inline-error page-error">
          <AlertCircle size={15} />
          Could not load saved rubric analyses: {rubricLibraryError}
        </div>
      )}


      <ProposalAnalysisWorkspace
        proposals={proposals}
        completedRubrics={completedRubrics}
        selectedProposalId={selectedProposalId}
        selectedRubricId={selectedRubricId}
        setSelectedProposalId={setSelectedProposalId}
        setSelectedRubricId={setSelectedRubricId}
        selectedProposal={selectedProposal}
        selectedRubric={selectedRubric}
        proposalAnalyzing={proposalAnalyzing}
        proposalAnalysisError={proposalAnalysisError}
        activeProposalAnalysis={activeProposalAnalysis}
        proposalAnalyses={proposalAnalyses}
        onAnalyze={handleProposalAnalysis}
        onSelectAnalysis={setActiveProposalAnalysis}
      />


      <section className="library-section">
        <div className="library-heading">
          <div>
            <h2>Your document library</h2>

            <p>
              {documents.length} document
              {documents.length === 1 ? "" : "s"} stored in your
              workspace
            </p>
          </div>

          <span className="library-count">
            {documents.length} TOTAL
          </span>
        </div>


        {loading ? (
          <div className="library-empty">
            <LoaderCircle className="spin" />
            Loading your documents…
          </div>
        ) : documents.length === 0 ? (
          <div className="library-empty">
            <FileText size={28} />
            <strong>No documents uploaded yet</strong>
            <span>
              Your uploaded proposals and templates will appear here.
            </span>
          </div>
        ) : (
          <>
            <DocumentGroup
              title="Student proposals"
              items={proposals}
              onDelete={removeDocument}
              deleting={deleting}
            />

            <DocumentGroup
              title="Reviewer templates"
              items={templates}
              onDelete={removeDocument}
              deleting={deleting}
              rubricsByTemplate={rubricsByTemplate}
              analyzingId={analyzingId}
              expandedRubricId={expandedRubricId}
              rubricErrors={rubricErrors}
              onAnalyze={handleAnalyzeTemplate}
              onToggleRubric={(id) =>
                setExpandedRubricId((current) =>
                  current === id ? null : id
                )
              }
            />
          </>
        )}
      </section>


      <div className="document-note">
        <CheckCircle2 size={15} />
        Uploaded files are validated and text is extracted. Reviewer
        templates can be analyzed with Rubric Intelligence, and
        completed rubrics can be used for Proposal Analysis.
      </div>
    </div>
  );
}


function ProposalAnalysisWorkspace({
  proposals,
  completedRubrics,
  selectedProposalId,
  selectedRubricId,
  setSelectedProposalId,
  setSelectedRubricId,
  selectedProposal,
  selectedRubric,
  proposalAnalyzing,
  proposalAnalysisError,
  activeProposalAnalysis,
  proposalAnalyses,
  onAnalyze,
  onSelectAnalysis,
}) {
  return (
    <section className="proposal-analysis-workspace">
      <div className="proposal-analysis-heading">
        <div>
          <span className="rubric-eyebrow">
            <BookOpenCheck size={14} />
            FEATURE 4 · PROPOSAL ANALYSIS
          </span>

          <h2>Analyze a research proposal</h2>

          <p>
            Select a student proposal and a completed reviewer rubric.
            ScholarReview will structure the academic content without
            scoring or changing the original document.
          </p>
        </div>

        <div className="proposal-analysis-badge">
          <ShieldCheck size={15} />
          Local AI analysis
        </div>
      </div>


      <div className="proposal-analysis-selector-grid">
        <div className="analysis-selector">
          <label htmlFor="proposal-select">
            Student proposal
          </label>

          <select
            id="proposal-select"
            value={selectedProposalId}
            onChange={(event) => {
              setSelectedProposalId(event.target.value);
              onSelectAnalysis(null);
            }}
            disabled={proposalAnalyzing}
          >
            <option value="">
              {proposals.length === 0
                ? "No proposals uploaded"
                : "Select a proposal"}
            </option>

            {proposals.map((proposal) => (
              <option key={proposal.id} value={proposal.id}>
                {proposal.original_filename}
              </option>
            ))}
          </select>

          {selectedProposal && (
            <span className="analysis-selector-meta">
              {selectedProposal.extension
                .toUpperCase()
                .replace(".", "")}{" "}
              · {formatBytes(selectedProposal.size_bytes)}
            </span>
          )}
        </div>


        <div className="analysis-selector">
          <label htmlFor="rubric-select">
            Reviewer rubric
          </label>

          <select
            id="rubric-select"
            value={selectedRubricId}
            onChange={(event) => {
              setSelectedRubricId(event.target.value);
              onSelectAnalysis(null);
            }}
            disabled={proposalAnalyzing}
          >
            <option value="">
              {completedRubrics.length === 0
                ? "No completed rubrics"
                : "Select a completed rubric"}
            </option>

            {completedRubrics.map((rubric) => (
              <option key={rubric.id} value={rubric.id}>
                {rubric.rubric_title}
              </option>
            ))}
          </select>

          {selectedRubric && (
            <span className="analysis-selector-meta">
              {selectedRubric.criteria?.length || 0} criteria ·{" "}
              {selectedRubric.mandatory_requirements?.length || 0}{" "}
              mandatory requirements
            </span>
          )}
        </div>
      </div>


      <div className="proposal-analysis-action-row">
        <div>
          {selectedProposal && selectedRubric ? (
            <span>
              Ready to analyze{" "}
              <strong>{selectedProposal.original_filename}</strong>{" "}
              against{" "}
              <strong>{selectedRubric.rubric_title}</strong>.
            </span>
          ) : (
            <span>
              Choose both documents to begin proposal analysis.
            </span>
          )}
        </div>

        <button
          className="button button-primary"
          onClick={onAnalyze}
          disabled={
            proposalAnalyzing ||
            !selectedProposalId ||
            !selectedRubricId
          }
        >
          {proposalAnalyzing ? (
            <>
              <LoaderCircle className="spin" size={16} />
              Analyzing proposal…
            </>
          ) : (
            <>
              <Sparkles size={16} />
              Analyze Proposal
            </>
          )}
        </button>
      </div>


      {proposalAnalysisError && (
        <div className="inline-error page-error">
          <AlertCircle size={15} />
          {proposalAnalysisError}
        </div>
      )}


      {proposalAnalyzing && (
        <div className="rubric-progress proposal-analysis-progress">
          <LoaderCircle className="spin" size={20} />

          <div>
            <strong>Analyzing student proposal</strong>

            <span>
              Ollama is identifying the research problem, objectives,
              questions, methodology, contributions, missing sections
              and other academic information. This may take a few
              minutes.
            </span>
          </div>
        </div>
      )}


      {proposalAnalyses.length > 0 && (
        <div className="proposal-analysis-history">
          <div className="proposal-analysis-history-heading">
            <div>
              <strong>Previous proposal analyses</strong>
              <span>
                Select an existing analysis to inspect its findings.
              </span>
            </div>
          </div>

          <div className="proposal-analysis-history-list">
            {proposalAnalyses.map((analysis) => (
              <button
                type="button"
                key={analysis.id}
                className={`proposal-analysis-history-item ${
                  activeProposalAnalysis?.id === analysis.id
                    ? "active"
                    : ""
                }`}
                onClick={() => {
                  onSelectAnalysis(analysis);
                  setSelectedProposalId(
                    String(analysis.proposal_document_id)
                  );
                  setSelectedRubricId(String(analysis.rubric_id));
                }}
              >
                <FileText size={16} />

                <span>
                  <strong>{analysis.proposal_filename}</strong>
                  <small>{analysis.rubric_title}</small>
                </span>

                <em
                  className={`analysis-status analysis-status-${analysis.analysis_status}`}
                >
                  {analysis.analysis_status}
                </em>
              </button>
            ))}
          </div>
        </div>
      )}


      {activeProposalAnalysis?.analysis_status === "completed" &&
        activeProposalAnalysis.analysis && (
          <ProposalAnalysisResultView
            result={activeProposalAnalysis}
          />
        )}
    </section>
  );
}


function ProposalAnalysisResultView({ result }) {
  const analysis = result.analysis;

  const sectionItems = [
    analysis.background,
    analysis.problem_statement,
    analysis.research_gap,
    analysis.aim,
    analysis.literature_review,
    analysis.methodology,
  ];


  return (
    <section className="proposal-analysis-result">
      <div className="proposal-result-header">
        <div>
          <span className="rubric-eyebrow">
            <CheckCircle2 size={14} />
            ANALYSIS COMPLETE
          </span>

          <h3>
            {analysis.research_title ||
              result.proposal_filename}
          </h3>

          <p>
            {result.proposal_filename} · {result.rubric_title}
          </p>
        </div>

        <span className="rubric-complete-indicator">
          <CheckCircle2 size={15} />
          Structured analysis
        </span>
      </div>


      <div className="proposal-summary-grid">
        <div>
          <strong>{analysis.objectives?.length || 0}</strong>
          <span>Objectives</span>
        </div>

        <div>
          <strong>
            {analysis.research_questions?.length || 0}
          </strong>
          <span>Research questions</span>
        </div>

        <div>
          <strong>
            {analysis.proposed_methods?.length || 0}
          </strong>
          <span>Methods identified</span>
        </div>

        <div>
          <strong>
            {analysis.sections_missing?.length || 0}
          </strong>
          <span>Missing sections</span>
        </div>
      </div>


      {analysis.abstract && (
        <div className="proposal-result-section">
          <h4>Abstract</h4>
          <p>{analysis.abstract}</p>
        </div>
      )}


      <div className="proposal-result-section">
        <h4>Academic sections</h4>

        <div className="proposal-section-grid">
          {sectionItems.map((section, index) => (
            <ProposalSectionCard
              key={`${section?.section_name || "section"}-${index}`}
              section={section}
            />
          ))}
        </div>
      </div>


      <div className="proposal-result-columns">
        <AnalysisListCard
          title="Research objectives"
          items={analysis.objectives}
          empty="No explicit objectives were identified."
        />

        <AnalysisListCard
          title="Research questions"
          items={analysis.research_questions}
          empty="No explicit research questions were identified."
        />
      </div>


      <div className="proposal-result-columns">
        <AnalysisListCard
          title="Hypotheses"
          items={analysis.hypotheses}
          empty="No explicit hypotheses were identified."
        />

        <AnalysisListCard
          title="Proposed methods"
          items={analysis.proposed_methods}
          empty="No explicit methods were identified."
        />
      </div>


      <div className="proposal-result-columns">
        <AnalysisListCard
          title="Expected contributions"
          items={analysis.expected_contributions}
          empty="No explicit contributions were identified."
        />

        <AnalysisListCard
          title="Expected outputs"
          items={analysis.expected_outputs}
          empty="No explicit expected outputs were identified."
        />
      </div>


      <div className="proposal-result-columns">
        <AnalysisListCard
          title="Academic strengths"
          items={analysis.academic_strengths}
          empty="No strengths were identified by the analysis."
        />

        <AnalysisListCard
          title="Potential weaknesses"
          items={analysis.potential_weaknesses}
          empty="No specific weaknesses were identified."
        />
      </div>


      <div className="proposal-result-columns">
        <AnalysisListCard
          title="Missing sections"
          items={analysis.sections_missing}
          empty="No clearly missing sections were identified."
        />

        <AnalysisListCard
          title="Unresolved information"
          items={analysis.unresolved_information}
          empty="No unresolved information was identified."
        />
      </div>


      <div className="proposal-result-columns">
        <TextAnalysisCard
          title="Research design"
          value={analysis.research_design}
        />

        <TextAnalysisCard
          title="Study population / data"
          value={analysis.study_population_or_data}
        />
      </div>


      <div className="proposal-result-columns">
        <TextAnalysisCard
          title="Data collection"
          value={analysis.data_collection}
        />

        <TextAnalysisCard
          title="Evaluation strategy"
          value={analysis.evaluation_strategy}
        />
      </div>


      <div className="proposal-result-columns">
        <TextAnalysisCard
          title="Ethical considerations"
          value={analysis.ethical_considerations}
        />

        <TextAnalysisCard
          title="Reference observations"
          value={
            analysis.references_present
              ? analysis.reference_observations ||
                "References are present."
              : "No references were identified."
          }
        />
      </div>


      <div className="proposal-overall-summary">
        <h4>Overall analysis</h4>

        <p>
          {analysis.overall_summary ||
            "No overall summary was returned."}
        </p>
      </div>


      <div className="rubric-review-note">
        <ShieldCheck size={16} />

        <span>
          This is an AI-assisted content analysis. It does not score
          the proposal or replace human academic review. Criterion
          evaluation will be handled in the next feature.
        </span>
      </div>
    </section>
  );
}


function ProposalSectionCard({ section }) {
  if (!section) return null;

  return (
    <article
      className={`proposal-section-card ${
        section.present ? "present" : "missing"
      }`}
    >
      <div className="proposal-section-card-top">
        <strong>{section.section_name}</strong>

        <span>
          {section.present ? "Present" : "Not identified"}
        </span>
      </div>

      {section.summary && (
        <p>{section.summary}</p>
      )}

      {section.evidence && (
        <div className="proposal-evidence">
          <small>Evidence</small>
          <span>{section.evidence}</span>
        </div>
      )}
    </article>
  );
}


function AnalysisListCard({ title, items = [], empty }) {
  return (
    <div className="analysis-list-card">
      <h4>{title}</h4>

      {items.length === 0 ? (
        <p className="analysis-empty">{empty}</p>
      ) : (
        <ul>
          {items.map((item, index) => (
            <li key={`${item}-${index}`}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}


function TextAnalysisCard({ title, value }) {
  return (
    <div className="analysis-text-card">
      <h4>{title}</h4>

      <p>
        {value || "No information was identified."}
      </p>
    </div>
  );
}


function DocumentGroup({
  title,
  items,
  onDelete,
  deleting,
  rubricsByTemplate = {},
  analyzingId = null,
  expandedRubricId = null,
  rubricErrors = {},
  onAnalyze,
  onToggleRubric,
}) {
  const isTemplateGroup = title === "Reviewer templates";

  return (
    <div className="document-group">
      <h3>
        {title}
        <span>{items.length}</span>
      </h3>

      {items.length === 0 ? (
        <p className="group-empty">
          No {title.toLowerCase()} uploaded.
        </p>
      ) : (
        <div className="document-list">
          {items.map((doc) => {
            const rubric = rubricsByTemplate[doc.id];
            const isAnalyzing = analyzingId === doc.id;
            const isExpanded = expandedRubricId === doc.id;
            const analysisError = rubricErrors[doc.id];

            return (
              <div className="document-entry" key={doc.id}>
                <article className="document-row">
                  <span className="document-file-icon">
                    <FileText size={19} />
                  </span>

                  <div className="document-main">
                    <strong>{doc.original_filename}</strong>

                    <span>
                      {doc.extension.toUpperCase().replace(".", "")} ·{" "}
                      {formatBytes(doc.size_bytes)} ·{" "}
                      {formatDate(doc.created_at)}
                    </span>
                  </div>

                  <span className="document-status">
                    <CheckCircle2 size={13} />

                    {doc.processing_status === "extracted"
                      ? "Text extracted"
                      : "Uploaded"}
                  </span>

                  <div className="document-actions">
                    <button
                      title="Download original"
                      onClick={() =>
                        downloadDocument(
                          doc.id,
                          doc.original_filename
                        ).catch((err) => alert(err.message))
                      }
                    >
                      <Download size={16} />
                    </button>

                    <button
                      title="Delete document"
                      disabled={deleting === doc.id}
                      onClick={() => onDelete(doc)}
                    >
                      {deleting === doc.id ? (
                        <LoaderCircle
                          className="spin"
                          size={16}
                        />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  </div>

                  {isTemplateGroup && (
                    <div className="rubric-row-actions">
                      {rubric?.extraction_status === "completed" && (
                        <button
                          className="button button-secondary button-small"
                          onClick={() =>
                            onToggleRubric(doc.id)
                          }
                        >
                          <ClipboardCheck size={15} />

                          {isExpanded
                            ? "Hide rubric"
                            : "View rubric"}

                          {isExpanded ? (
                            <ChevronUp size={14} />
                          ) : (
                            <ChevronDown size={14} />
                          )}
                        </button>
                      )}

                      <button
                        className="button button-primary button-small"
                        onClick={() => onAnalyze(doc)}
                        disabled={
                          isAnalyzing ||
                          !doc.processing_status?.includes(
                            "extracted"
                          )
                        }
                        title={
                          !doc.processing_status?.includes(
                            "extracted"
                          )
                            ? "This template has no extracted text"
                            : "Analyze this reviewer template"
                        }
                      >
                        {isAnalyzing ? (
                          <>
                            <LoaderCircle
                              className="spin"
                              size={15}
                            />
                            Analyzing…
                          </>
                        ) : (
                          <>
                            <Sparkles size={15} />
                            {rubric
                              ? "Re-analyze"
                              : "Analyze Template"}
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </article>

                {isTemplateGroup && rubric && (
                  <div className="rubric-status-line">
                    <span
                      className={`rubric-status rubric-status-${rubric.extraction_status}`}
                    >
                      {rubric.extraction_status === "completed"
                        ? "Rubric analyzed"
                        : rubric.extraction_status === "failed"
                          ? "Analysis failed"
                          : rubric.extraction_status}
                    </span>

                    {rubric.model_name && (
                      <span>
                        Model: {rubric.model_name}
                      </span>
                    )}

                    {rubric.analyzed_at && (
                      <span>
                        Analyzed {formatDate(rubric.analyzed_at)}
                      </span>
                    )}
                  </div>
                )}

                {analysisError && (
                  <div className="rubric-error">
                    <AlertCircle size={15} />
                    {analysisError}
                  </div>
                )}

                {isTemplateGroup && isAnalyzing && (
                  <div className="rubric-progress">
                    <LoaderCircle
                      className="spin"
                      size={19}
                    />

                    <div>
                      <strong>
                        Analyzing reviewer template
                      </strong>

                      <span>
                        Ollama is identifying the rubric
                        criteria, information fields and
                        mandatory requirements. This may take
                        a few minutes.
                      </span>
                    </div>
                  </div>
                )}

                {isTemplateGroup &&
                  isExpanded &&
                  rubric?.extraction_status === "completed" && (
                    <RubricPreview rubric={rubric} />
                  )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}


function RubricPreview({ rubric }) {
  const criteria = rubric.criteria || [];
  const studentFields = rubric.student_fields || [];
  const reviewerFields = rubric.reviewer_fields || [];
  const requirements = rubric.mandatory_requirements || [];

  return (
    <section className="rubric-preview">
      <div className="rubric-preview-heading">
        <div>
          <span className="rubric-eyebrow">
            <ClipboardCheck size={14} />
            EXTRACTED REVIEW RUBRIC
          </span>

          <h3>{rubric.rubric_title}</h3>

          <p>
            Review the fields and criteria identified in your
            original institutional template.
          </p>
        </div>

        <span className="rubric-complete-indicator">
          <CheckCircle2 size={15} />
          Analysis complete
        </span>
      </div>


      <div className="rubric-summary-grid">
        <div>
          <strong>{criteria.length}</strong>
          <span>Review criteria</span>
        </div>

        <div>
          <strong>{studentFields.length}</strong>
          <span>Student fields</span>
        </div>

        <div>
          <strong>{reviewerFields.length}</strong>
          <span>Reviewer fields</span>
        </div>

        <div>
          <strong>{requirements.length}</strong>
          <span>Mandatory requirements</span>
        </div>
      </div>


      <RubricFieldSection
        title="Student information fields"
        items={studentFields}
      />

      <RubricFieldSection
        title="Reviewer information fields"
        items={reviewerFields}
      />


      <div className="rubric-detail-section">
        <h4>Assessment criteria</h4>

        {criteria.length === 0 ? (
          <p className="rubric-no-data">
            No assessment criteria were identified.
          </p>
        ) : (
          <div className="rubric-criteria-list">
            {criteria.map((item, index) => (
              <article
                className="rubric-criterion"
                key={index}
              >
                <div className="rubric-criterion-top">
                  <span className="rubric-criterion-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <strong>{item.criterion}</strong>

                  <span className="rubric-response-type">
                    {(item.response_type || "unknown").replace(
                      "_",
                      " / "
                    )}
                  </span>
                </div>

                {item.description && (
                  <p>{item.description}</p>
                )}

                <div className="rubric-criterion-tags">
                  {item.required && <span>Required</span>}

                  {item.requires_comment && (
                    <span>Comment required</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>


      <div className="rubric-detail-section">
        <h4>Mandatory requirements</h4>

        {requirements.length === 0 ? (
          <p className="rubric-no-data">
            No explicit mandatory requirements were identified
            in the template.
          </p>
        ) : (
          <div className="rubric-requirements-list">
            {requirements.map((item, index) => (
              <article key={index}>
                <CheckCircle2 size={16} />

                <div>
                  <strong>{item.requirement}</strong>

                  <span>
                    {item.category}
                    {item.value ? ` · ${item.value}` : ""}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>


      <div className="rubric-review-note">
        <ShieldCheck size={16} />

        AI-extracted content should be checked against the original
        institutional template before it is used for proposal
        assessment.
      </div>
    </section>
  );
}


function RubricFieldSection({ title, items }) {
  return (
    <div className="rubric-detail-section">
      <h4>{title}</h4>

      {items.length === 0 ? (
        <p className="rubric-no-data">
          No fields were identified in this category.
        </p>
      ) : (
        <div className="rubric-field-list">
          {items.map((item, index) => (
            <span key={`${item}-${index}`}>{item}</span>
          ))}
        </div>
      )}
    </div>
  );
}
