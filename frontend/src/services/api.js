const API_BASE = "/api";

/**
 * Get a CSRF token for the current authenticated session.
 */
export async function getCsrfToken() {
  const response = await fetch(`${API_BASE}/auth/csrf`, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Unable to initialise secure session.");
  }

  const data = await response.json();

  if (!data?.csrf_token) {
    throw new Error("Unable to initialise secure session.");
  }

  return data.csrf_token;
}

/**
 * Standard JSON API request helper.
 *
 * Automatically:
 * - sends authentication cookies
 * - obtains a CSRF token for state-changing requests
 * - sets JSON content type when appropriate
 * - handles FastAPI validation errors
 */
export async function apiRequest(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();

  const isFormData = options.body instanceof FormData;
  const isStateChangingMethod = !["GET", "HEAD", "OPTIONS"].includes(method);

  const headers = {
    ...(isFormData
      ? {}
      : {
          "Content-Type": "application/json",
        }),
    ...(options.headers || {}),
  };

  if (isStateChangingMethod) {
    headers["X-CSRF-Token"] = await getCsrfToken();
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  const contentType = response.headers.get("content-type") || "";

  let data = {};

  if (contentType.includes("application/json")) {
    data = await response.json().catch(() => ({}));
  } else {
    const text = await response.text().catch(() => "");
    data = text ? { detail: text } : {};
  }

  if (!response.ok) {
    const detail = data?.detail;

    let message = "The request could not be completed.";

    if (typeof detail === "string") {
      message = detail;
    } else if (Array.isArray(detail)) {
      message = detail
        .map((item) => {
          if (typeof item === "string") {
            return item;
          }

          if (item?.msg) {
            return item.msg;
          }

          return "Invalid request.";
        })
        .join("; ");
    } else if (data?.message && typeof data.message === "string") {
      message = data.message;
    }

    throw new Error(message);
  }

  return data;
}

/**
 * Upload a proposal or reviewer template document.
 *
 * @param {File} file
 * @param {"proposal"|"template"} documentType
 */
export async function uploadDocument(file, documentType) {
  if (!file) {
    throw new Error("Please select a file.");
  }

  if (!documentType) {
    throw new Error("Document type is required.");
  }

  const form = new FormData();

  form.append("file", file);
  form.append("document_type", documentType);

  const csrfToken = await getCsrfToken();

  const response = await fetch(`${API_BASE}/documents`, {
    method: "POST",
    credentials: "include",
    headers: {
      "X-CSRF-Token": csrfToken,
    },
    body: form,
  });

  const contentType = response.headers.get("content-type") || "";

  let data = {};

  if (contentType.includes("application/json")) {
    data = await response.json().catch(() => ({}));
  } else {
    const text = await response.text().catch(() => "");
    data = text ? { detail: text } : {};
  }

  if (!response.ok) {
    const detail = data?.detail;

    if (typeof detail === "string") {
      throw new Error(detail);
    }

    if (Array.isArray(detail)) {
      throw new Error(
        detail
          .map((item) =>
            typeof item === "string"
              ? item
              : item?.msg || "Invalid upload request."
          )
          .join("; ")
      );
    }

    throw new Error(
      data?.message || "Document upload failed."
    );
  }

  return data;
}

/**
 * Download a stored document.
 */
export async function downloadDocument(documentId, filename) {
  if (!documentId) {
    throw new Error("Document ID is required.");
  }

  const response = await fetch(
    `${API_BASE}/documents/${documentId}/download`,
    {
      method: "GET",
      credentials: "include",
    }
  );

  if (!response.ok) {
    const contentType = response.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const data = await response.json().catch(() => ({}));

      throw new Error(
        typeof data?.detail === "string"
          ? data.detail
          : "Unable to download this document."
      );
    }

    throw new Error("Unable to download this document.");
  }

  const blob = await response.blob();

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename || `document-${documentId}`;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 100);
}

/**
 * Delete a stored document.
 */
export async function deleteDocument(documentId) {
  if (!documentId) {
    throw new Error("Document ID is required.");
  }

  return apiRequest(`/documents/${documentId}`, {
    method: "DELETE",
  });
}

/**
 * Get all documents belonging to the authenticated user.
 */
export async function getDocuments() {
  return apiRequest("/documents");
}

/* ============================================================
   Rubric Intelligence
   ============================================================ */

/**
 * Analyze a reviewer template and create/update its rubric intelligence.
 */
export async function analyzeRubric(templateDocumentId) {
  if (!templateDocumentId) {
    throw new Error("Reviewer template is required.");
  }

  return apiRequest(`/rubrics/analyze/${templateDocumentId}`, {
    method: "POST",
  });
}

/**
 * Get all analyzed rubrics belonging to the authenticated user.
 */
export async function getRubrics() {
  return apiRequest("/rubrics");
}

/**
 * Get a single rubric by ID.
 */
export async function getRubric(rubricId) {
  if (!rubricId) {
    throw new Error("Rubric ID is required.");
  }

  return apiRequest(`/rubrics/${rubricId}`);
}

/* ============================================================
   Feature 4 - Proposal Analysis
   ============================================================ */

/**
 * Analyze a student research proposal against a selected rubric.
 *
 * The backend performs proposal-level structural and academic
 * analysis. Criterion-level YES/NO decisions are handled later
 * by Feature 5.
 */
export async function analyzeProposal(
  proposalDocumentId,
  rubricId
) {
  if (!proposalDocumentId) {
    throw new Error("Student proposal is required.");
  }

  if (!rubricId) {
    throw new Error("Reviewer rubric is required.");
  }

  return apiRequest(
    `/proposal-analyses/analyze/${proposalDocumentId}`,
    {
      method: "POST",
      body: JSON.stringify({
        rubric_id: Number(rubricId),
      }),
    }
  );
}

/**
 * Get all proposal analyses belonging to the authenticated user.
 */
export async function getProposalAnalyses() {
  return apiRequest("/proposal-analyses");
}

/**
 * Get a single proposal analysis by ID.
 */
export async function getProposalAnalysis(analysisId) {
  if (!analysisId) {
    throw new Error("Analysis ID is required.");
  }

  return apiRequest(`/proposal-analyses/${analysisId}`);
}