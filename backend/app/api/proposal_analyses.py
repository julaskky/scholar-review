import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.dependencies import get_current_user
from app.db.database import get_db
from app.db.models import Document, ProposalAnalysis, Rubric, User
from app.schemas.proposal_analysis import (
    ProposalAnalysisRequest,
    ProposalAnalysisResponse,
)
from app.services.proposal_analysis_service import analyze_proposal


router = APIRouter(
    prefix="/proposal-analyses",
    tags=["Proposal analysis"],
)


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def load_json(value: str | None, default):
    """
    Safely deserialize JSON stored in the database.
    """
    if not value:
        return default

    try:
        return json.loads(value)
    except (json.JSONDecodeError, TypeError):
        return default


def serialize_analysis(
    record: ProposalAnalysis,
    proposal_filename: str = "",
    rubric_title: str = "",
) -> dict:
    """
    Convert a ProposalAnalysis database record into the API response format.
    """
    analysis = load_json(record.analysis_json, None)

    return {
        "id": record.id,
        "proposal_document_id": record.proposal_document_id,
        "rubric_id": record.rubric_id,
        "proposal_filename": proposal_filename,
        "rubric_title": rubric_title,
        "analysis_status": record.analysis_status,
        "analysis": analysis,
        "model_name": record.model_name,
        "error_message": record.error_message,
        "created_at": record.created_at,
        "analyzed_at": record.analyzed_at,
    }


@router.post(
    "/analyze/{proposal_document_id}",
    response_model=ProposalAnalysisResponse,
    status_code=status.HTTP_200_OK,
)
async def analyze_proposal_document(
    proposal_document_id: int,
    payload: ProposalAnalysisRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Analyze a student proposal using a previously analyzed reviewer rubric.
    """

    # ---------------------------------------------------------
    # 1. Find the proposal and verify ownership
    # ---------------------------------------------------------
    proposal = (
        db.query(Document)
        .filter(
            Document.id == proposal_document_id,
            Document.owner_id == current_user.id,
        )
        .first()
    )

    if not proposal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Proposal document not found.",
        )

    if proposal.document_type != "proposal":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The selected document is not a student proposal.",
        )

    if proposal.processing_status not in {
        "extracted",
        "uploaded_no_text",
    }:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "The proposal is not ready for analysis. "
                f"Current status: {proposal.processing_status}."
            ),
        )

    if not proposal.extracted_text or not proposal.extracted_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The proposal does not contain extractable text.",
        )

    # ---------------------------------------------------------
    # 2. Find the rubric and verify ownership
    # ---------------------------------------------------------
    rubric = (
        db.query(Rubric)
        .filter(
            Rubric.id == payload.rubric_id,
            Rubric.owner_id == current_user.id,
        )
        .first()
    )

    if not rubric:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rubric not found.",
        )

    if rubric.extraction_status != "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The selected rubric has not completed analysis.",
        )

    # ---------------------------------------------------------
    # 3. Load the structured rubric information
    # ---------------------------------------------------------
    criteria = load_json(rubric.criteria_json, [])
    requirements = load_json(
        rubric.mandatory_requirements_json,
        [],
    )

    if not isinstance(criteria, list):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The stored rubric criteria are invalid.",
        )

    if not isinstance(requirements, list):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The stored rubric requirements are invalid.",
        )

    # ---------------------------------------------------------
    # 4. Find an existing analysis for this proposal + rubric
    # ---------------------------------------------------------
    existing = (
        db.query(ProposalAnalysis)
        .filter(
            ProposalAnalysis.owner_id == current_user.id,
            ProposalAnalysis.proposal_document_id == proposal.id,
            ProposalAnalysis.rubric_id == rubric.id,
        )
        .first()
    )

    if existing is None:
        existing = ProposalAnalysis(
            owner_id=current_user.id,
            proposal_document_id=proposal.id,
            rubric_id=rubric.id,
            analysis_status="pending",
            analysis_json="{}",
            model_name=settings.ollama_model,
            error_message=None,
            analyzed_at=None,
        )

        db.add(existing)
        db.commit()
        db.refresh(existing)

    else:
        existing.analysis_status = "pending"
        existing.analysis_json = "{}"
        existing.model_name = settings.ollama_model
        existing.error_message = None
        existing.analyzed_at = None

        db.commit()
        db.refresh(existing)

    # ---------------------------------------------------------
    # 5. Run local Ollama proposal analysis
    # ---------------------------------------------------------
    try:
        result = await analyze_proposal(
            proposal_text=proposal.extracted_text,
            rubric_title=rubric.rubric_title,
            rubric_criteria=criteria,
            mandatory_requirements=requirements,
        )

    except Exception as exc:
        db.rollback()

        # Re-fetch the record after rollback.
        failed_record = (
            db.query(ProposalAnalysis)
            .filter(
                ProposalAnalysis.id == existing.id,
                ProposalAnalysis.owner_id == current_user.id,
            )
            .first()
        )

        if failed_record:
            failed_record.analysis_status = "failed"
            failed_record.model_name = settings.ollama_model
            failed_record.error_message = str(exc)
            failed_record.analyzed_at = None

            db.commit()
            db.refresh(failed_record)

        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Proposal analysis failed: {exc}",
        ) from exc

    # ---------------------------------------------------------
    # 6. Store successful analysis
    # ---------------------------------------------------------
    try:
        existing.analysis_status = "completed"
        existing.analysis_json = result.model_dump_json()
        existing.model_name = settings.ollama_model
        existing.error_message = None
        existing.analyzed_at = utcnow()

        db.commit()
        db.refresh(existing)

    except Exception as exc:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The proposal analysis was generated but could not be saved.",
        ) from exc

    # ---------------------------------------------------------
    # 7. Return completed analysis
    # ---------------------------------------------------------
    return {
        "id": existing.id,
        "proposal_document_id": existing.proposal_document_id,
        "rubric_id": existing.rubric_id,
        "proposal_filename": proposal.original_filename,
        "rubric_title": rubric.rubric_title,
        "analysis_status": existing.analysis_status,
        "analysis": result,
        "model_name": existing.model_name,
        "error_message": existing.error_message,
        "created_at": existing.created_at,
        "analyzed_at": existing.analyzed_at,
    }


@router.get(
    "",
    response_model=list[ProposalAnalysisResponse],
)
def list_proposal_analyses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Return all proposal analyses belonging to the authenticated user.
    """

    records = (
        db.query(
            ProposalAnalysis,
            Document.original_filename,
            Rubric.rubric_title,
        )
        .join(
            Document,
            Document.id == ProposalAnalysis.proposal_document_id,
        )
        .join(
            Rubric,
            Rubric.id == ProposalAnalysis.rubric_id,
        )
        .filter(
            ProposalAnalysis.owner_id == current_user.id,
        )
        .order_by(
            ProposalAnalysis.created_at.desc()
        )
        .all()
    )

    results = []

    for record, filename, rubric_title in records:
        results.append(
            serialize_analysis(
                record,
                proposal_filename=filename,
                rubric_title=rubric_title,
            )
        )

    return results


@router.get(
    "/{analysis_id}",
    response_model=ProposalAnalysisResponse,
)
def get_proposal_analysis(
    analysis_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Return one proposal analysis belonging to the authenticated user.
    """

    result = (
        db.query(
            ProposalAnalysis,
            Document.original_filename,
            Rubric.rubric_title,
        )
        .join(
            Document,
            Document.id == ProposalAnalysis.proposal_document_id,
        )
        .join(
            Rubric,
            Rubric.id == ProposalAnalysis.rubric_id,
        )
        .filter(
            ProposalAnalysis.id == analysis_id,
            ProposalAnalysis.owner_id == current_user.id,
        )
        .first()
    )

    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Proposal analysis not found.",
        )

    record, filename, rubric_title = result

    return serialize_analysis(
        record,
        proposal_filename=filename,
        rubric_title=rubric_title,
    )