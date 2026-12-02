from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class RubricCriterion(BaseModel):
    criterion: str = Field(min_length=1, max_length=500)
    description: str = ""
    response_type: Literal["yes_no", "score", "text", "unknown"] = "unknown"
    requires_comment: bool = False
    required: bool = True


class RubricRequirement(BaseModel):
    requirement: str = Field(min_length=1, max_length=1000)
    category: str = "general"
    value: str | None = None


class RubricAnalysisResult(BaseModel):
    rubric_title: str = "Untitled rubric"
    student_fields: list[str] = Field(default_factory=list)
    reviewer_fields: list[str] = Field(default_factory=list)
    criteria: list[RubricCriterion] = Field(default_factory=list)
    mandatory_requirements: list[RubricRequirement] = Field(default_factory=list)


class RubricResponse(BaseModel):
    id: int
    template_document_id: int
    rubric_title: str
    student_fields: list[str]
    reviewer_fields: list[str]
    criteria: list[RubricCriterion]
    mandatory_requirements: list[RubricRequirement]
    extraction_status: str
    model_name: str | None
    error_message: str | None
    created_at: datetime
    analyzed_at: datetime | None

    model_config = ConfigDict(from_attributes=True)