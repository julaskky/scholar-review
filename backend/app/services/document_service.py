
from __future__ import annotations

import hashlib
import io
import re
import zipfile
from pathlib import Path

import pymupdf
from docx import Document as WordDocument
from fastapi import HTTPException, UploadFile

MAX_FILE_BYTES = 25 * 1024 * 1024
MAX_DOCX_ENTRIES = 2500
MAX_DOCX_UNCOMPRESSED = 100 * 1024 * 1024
MAX_EXTRACTED_CHARS = 2_000_000

# Both proposals and reviewer templates accept PDF and DOCX.
ALLOWED_PROPOSAL_EXTENSIONS = {".pdf", ".docx"}
ALLOWED_TEMPLATE_EXTENSIONS = {".pdf", ".docx"}

PDF_MEDIA_TYPE = "application/pdf"
DOCX_MEDIA_TYPE = (
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
)


def safe_display_filename(name: str) -> str:
    """Sanitize a display-only filename."""
    name = Path(name or "document").name.replace("\\", "_").replace("/", "_")
    name = re.sub(r"[^\w.() -]", "_", name, flags=re.UNICODE).strip(" .")
    return (name or "document")[:255]


async def read_limited(upload: UploadFile) -> bytes:
    """Read an uploaded file without exceeding the configured size limit."""
    chunks = []
    total = 0

    while True:
        chunk = await upload.read(1024 * 1024)

        if not chunk:
            break

        total += len(chunk)

        if total > MAX_FILE_BYTES:
            raise HTTPException(
                status_code=413,
                detail="File exceeds the 25 MB upload limit.",
            )

        chunks.append(chunk)

    data = b"".join(chunks)

    if not data:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty.",
        )

    return data


def _extract_pdf(data: bytes) -> tuple[str, str, int | None]:
    """Validate and extract readable text from a PDF."""
    if not data.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=415,
            detail="The file does not have a valid PDF signature.",
        )

    try:
        with pymupdf.open(stream=data, filetype="pdf") as pdf:
            if pdf.is_encrypted:
                raise HTTPException(
                    status_code=422,
                    detail="Password-protected PDFs are not supported.",
                )

            if pdf.page_count < 1 or pdf.page_count > 1000:
                raise HTTPException(
                    status_code=422,
                    detail="PDF must contain between 1 and 1,000 pages.",
                )

            text_parts = [
                page.get_text("text")
                for page in pdf
            ]

            text = "\n\n".join(text_parts)
            page_count = pdf.page_count

        if not text.strip():
            raise HTTPException(
                status_code=422,
                detail=(
                    "No readable text was found in this PDF. "
                    "It may contain scanned images rather than selectable text."
                ),
            )

        return (
            text[:MAX_EXTRACTED_CHARS],
            PDF_MEDIA_TYPE,
            page_count,
        )

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=422,
            detail="The PDF is damaged or could not be read.",
        )


def _extract_docx(data: bytes) -> tuple[str, str, int | None]:
    """Validate a DOCX package and extract paragraphs and table content."""
    if not data.startswith(b"PK\x03\x04"):
        raise HTTPException(
            status_code=415,
            detail="The file does not have a valid DOCX package signature.",
        )

    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            infos = archive.infolist()

            if len(infos) > MAX_DOCX_ENTRIES:
                raise HTTPException(
                    status_code=422,
                    detail="The Word document contains too many internal files.",
                )

            if sum(item.file_size for item in infos) > MAX_DOCX_UNCOMPRESSED:
                raise HTTPException(
                    status_code=422,
                    detail="The uncompressed Word document is too large.",
                )

            names = set(archive.namelist())

            if (
                "[Content_Types].xml" not in names
                or "word/document.xml" not in names
            ):
                raise HTTPException(
                    status_code=415,
                    detail="The file is not a valid DOCX document.",
                )

            if any(
                name.lower().endswith(("vbaproject.bin", ".bin"))
                for name in names
            ):
                raise HTTPException(
                    status_code=415,
                    detail=(
                        "Macro-enabled or binary-embedded Word files "
                        "are not accepted."
                    ),
                )

        document = WordDocument(io.BytesIO(data))

        parts = [
            paragraph.text
            for paragraph in document.paragraphs
            if paragraph.text.strip()
        ]

        for table in document.tables:
            for row in table.rows:
                parts.append(
                    " | ".join(cell.text.strip() for cell in row.cells)
                )

        text = "\n".join(parts)

        if not text.strip():
            raise HTTPException(
                status_code=422,
                detail="No readable text was found in this Word document.",
            )

        return (
            text[:MAX_EXTRACTED_CHARS],
            DOCX_MEDIA_TYPE,
            None,
        )

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=422,
            detail="The Word document is damaged or could not be read.",
        )


def validate_and_extract(
    data: bytes,
    extension: str,
    document_type: str,
) -> tuple[str, str, int | None]:
    """
    Validate and extract text from a proposal or reviewer template.

    Both document types accept PDF and DOCX.
    """
    ext = extension.lower()

    if document_type == "template":
        allowed_extensions = ALLOWED_TEMPLATE_EXTENSIONS
    elif document_type == "proposal":
        allowed_extensions = ALLOWED_PROPOSAL_EXTENSIONS
    else:
        raise HTTPException(
            status_code=422,
            detail="Invalid document type. Expected proposal or template.",
        )

    if ext not in allowed_extensions:
        accepted = ", ".join(sorted(allowed_extensions))

        raise HTTPException(
            status_code=415,
            detail=(
                f"Unsupported file type for {document_type}. "
                f"Accepted formats: {accepted}."
            ),
        )

    if ext == ".pdf":
        return _extract_pdf(data)

    if ext == ".docx":
        return _extract_docx(data)

    raise HTTPException(
        status_code=415,
        detail="Unsupported document format.",
    )


def calculate_sha256(data: bytes) -> str:
    """Calculate the SHA-256 checksum of an uploaded document."""
    return hashlib.sha256(data).hexdigest()
