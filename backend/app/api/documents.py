from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.dependencies import get_current_user
from app.core.security import validate_csrf
from app.db.database import get_db
from app.db.models import Document, User
from app.schemas.documents import DocumentDetail, DocumentResponse
from app.services.document_service import (
    calculate_sha256, read_limited, safe_display_filename, validate_and_extract,
)

router = APIRouter(prefix="/documents", tags=["Document management"])
STORAGE_ROOT = (Path(__file__).resolve().parents[2] / "storage").resolve()


def document_path(record: Document) -> Path:
    path = (STORAGE_ROOT / record.relative_path).resolve()
    if STORAGE_ROOT not in path.parents:
        raise HTTPException(status_code=404, detail="Document not found.")
    return path


@router.post("", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    request: Request,
    document_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    validate_csrf(request)
    if document_type not in {"proposal", "template"}:
        raise HTTPException(status_code=422, detail="Document type must be proposal or template.")
    original_name = safe_display_filename(file.filename or "document")
    extension = Path(original_name).suffix.lower()
    data = await read_limited(file)
    extracted_text, media_type, page_count = validate_and_extract(data, extension, document_type)

    category = "proposals" if document_type == "proposal" else "templates"
    owner_dir = STORAGE_ROOT / category / str(user.id)
    owner_dir.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid4().hex}{extension}"
    destination = owner_dir / stored_name
    relative_path = str(Path(category) / str(user.id) / stored_name)

    try:
        with destination.open("xb") as output:
            output.write(data)
        record = Document(
            owner_id=user.id,
            document_type=document_type,
            original_filename=original_name,
            stored_filename=stored_name,
            relative_path=relative_path,
            media_type=media_type,
            extension=extension,
            size_bytes=len(data),
            sha256=calculate_sha256(data),
            extracted_text=extracted_text,
            page_count=page_count,
            processing_status="extracted" if extracted_text.strip() else "uploaded_no_text",
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        return record
    except Exception:
        db.rollback()
        destination.unlink(missing_ok=True)
        raise
    finally:
        await file.close()


@router.get("", response_model=list[DocumentResponse])
def list_documents(
    document_type: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = db.query(Document).filter(Document.owner_id == user.id)
    if document_type:
        if document_type not in {"proposal", "template"}:
            raise HTTPException(status_code=422, detail="Invalid document type filter.")
        query = query.filter(Document.document_type == document_type)
    return query.order_by(Document.created_at.desc()).all()


@router.get("/{document_id}", response_model=DocumentDetail)
def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    record = db.query(Document).filter(Document.id == document_id, Document.owner_id == user.id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Document not found.")
    return DocumentDetail(
        **{column.name: getattr(record, column.name) for column in Document.__table__.columns if column.name != "extracted_text"},
        extracted_text_preview=record.extracted_text[:12000],
        extracted_character_count=len(record.extracted_text),
    )


@router.get("/{document_id}/download")
def download_document(
    document_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    record = db.query(Document).filter(Document.id == document_id, Document.owner_id == user.id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Document not found.")
    path = document_path(record)
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Stored document is unavailable.")
    return FileResponse(path, media_type=record.media_type, filename=record.original_filename, content_disposition_type="attachment")


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: int,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    validate_csrf(request)
    record = db.query(Document).filter(Document.id == document_id, Document.owner_id == user.id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Document not found.")
    path = document_path(record)
    db.delete(record)
    db.commit()
    path.unlink(missing_ok=True)
    return None
