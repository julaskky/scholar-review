import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.dependencies import get_current_user
from app.core.security import validate_csrf
from app.db.database import get_db
from app.db.models import Document, Rubric, User
from app.schemas.rubrics import RubricResponse
from app.services.ollama_service import analyze_template_text


router = APIRouter(prefix="/rubrics", tags=["Rubric intelligence"])

MAX_TEMPLATE_TEXT_LENGTH = 80000


def utcnow():
    return datetime.now(timezone.utc)


def serialize_rubric(record: Rubric) -> RubricResponse:
    return RubricResponse(
        id=record.id,
        template_document_id=record.template_document_id,
        rubric_title=record.rubric_title,
        student_fields=json.loads(record.student_fields_json),
        reviewer_fields=json.loads(record.reviewer_fields_json),
        criteria=json.loads(record.criteria_json),
        mandatory_requirements=json.loads(record.mandatory_requirements_json),
        extraction_status=record.extraction_status,
        model_name=record.model_name,
        error_message=record.error_message,
        created_at=record.created_at,
        analyzed_at=record.analyzed_at,
    )


@router.post("/analyze/{template_document_id}", response_model=RubricResponse)
async def analyze_rubric(
    template_document_id: int,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    validate_csrf(request)

    document = (
        db.query(Document)
        .filter(
            Document.id == template_document_id,
            Document.owner_id == user.id,
            Document.document_type == "template",
        )
        .first()
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Reviewer template not found.",
        )

    template_text = (document.extracted_text or "").strip()

    if not template_text:
        raise HTTPException(
            status_code=422,
            detail="This template contains no extractable text.",
        )

    if len(template_text) > MAX_TEMPLATE_TEXT_LENGTH:
        raise HTTPException(
            status_code=413,
            detail=(
                "The extracted template text is too large for this analysis. "
                "Please use a shorter reviewer template."
            ),
        )

    rubric = (
        db.query(Rubric)
        .filter(
            Rubric.template_document_id == document.id,
            Rubric.owner_id == user.id,
        )
        .first()
    )

    if rubric is None:
        rubric = Rubric(
            owner_id=user.id,
            template_document_id=document.id,
            rubric_title="Analysis in progress",
            extraction_status="processing",
            model_name=settings.ollama_model,
        )
        db.add(rubric)
    else:
        rubric.extraction_status = "processing"
        rubric.error_message = None
        rubric.model_name = settings.ollama_model

    db.commit()
    db.refresh(rubric)

    try:
        result = await analyze_template_text(template_text)

        rubric.rubric_title = result.rubric_title
        rubric.student_fields_json = json.dumps(
            result.student_fields, ensure_ascii=False
        )
        rubric.reviewer_fields_json = json.dumps(
            result.reviewer_fields, ensure_ascii=False
        )
        rubric.criteria_json = json.dumps(
            [item.model_dump() for item in result.criteria],
            ensure_ascii=False,
        )
        rubric.mandatory_requirements_json = json.dumps(
            [item.model_dump() for item in result.mandatory_requirements],
            ensure_ascii=False,
        )
        rubric.extraction_status = "completed"
        rubric.model_name = settings.ollama_model
        rubric.error_message = None
        rubric.analyzed_at = utcnow()

        db.commit()
        db.refresh(rubric)

        return serialize_rubric(rubric)

    except Exception as exc:
        db.rollback()

        failed_rubric = (
            db.query(Rubric)
            .filter(
                Rubric.template_document_id == document.id,
                Rubric.owner_id == user.id,
            )
            .first()
        )

        if failed_rubric:
            failed_rubric.extraction_status = "failed"
            failed_rubric.error_message = str(exc)[:2000]
            failed_rubric.model_name = settings.ollama_model
            db.commit()

        raise HTTPException(
            status_code=502,
            detail=f"Rubric analysis failed: {exc}",
        ) from exc


@router.get("", response_model=list[RubricResponse])
def list_rubrics(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    records = (
        db.query(Rubric)
        .filter(Rubric.owner_id == user.id)
        .order_by(Rubric.created_at.desc())
        .all()
    )

    return [serialize_rubric(record) for record in records]


@router.get("/{rubric_id}", response_model=RubricResponse)
def get_rubric(
    rubric_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    record = (
        db.query(Rubric)
        .filter(
            Rubric.id == rubric_id,
            Rubric.owner_id == user.id,
        )
        .first()
    )

    if not record:
        raise HTTPException(status_code=404, detail="Rubric not found.")

    return serialize_rubric(record)