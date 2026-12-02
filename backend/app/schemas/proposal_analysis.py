
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ProposalSection(BaseModel):
    section_name: str = Field(min_length=1, max_length=150)
    present: bool = False
    summary: str = ""
    evidence: str = ""


class ProposalAnalysisResult(BaseModel):
    research_title: str = ""
    abstract: str = ""

    background: ProposalSection = Field(
        default_factory=lambda: ProposalSection(section_name="Background")
    )

    problem_statement: ProposalSection = Field(
        default_factory=lambda: ProposalSection(section_name="Problem Statement")
    )

    research_gap: ProposalSection = Field(
        default_factory=lambda: ProposalSection(section_name="Research Gap")
    )

    aim: ProposalSection = Field(
        default_factory=lambda: ProposalSection(section_name="Research Aim")
    )

    objectives: list[str] = Field(default_factory=list)

    research_questions: list[str] = Field(default_factory=list)

    hypotheses: list[str] = Field(default_factory=list)

    literature_review: ProposalSection = Field(
        default_factory=lambda: ProposalSection(section_name="Literature Review")
    )

    methodology: ProposalSection = Field(
        default_factory=lambda: ProposalSection(section_name="Methodology")
    )

    research_design: str = ""

    study_population_or_data: str = ""

    data_collection: str = ""

    proposed_methods: list[str] = Field(default_factory=list)

    evaluation_strategy: str = ""

    expected_contributions: list[str] = Field(default_factory=list)

    expected_outputs: list[str] = Field(default_factory=list)

    ethical_considerations: str = ""

    limitations: list[str] = Field(default_factory=list)

    references_present: bool = False
    reference_observations: str = ""

    sections_found: list[str] = Field(default_factory=list)

    sections_missing: list[str] = Field(default_factory=list)

    academic_strengths: list[str] = Field(default_factory=list)

    potential_weaknesses: list[str] = Field(default_factory=list)

    unresolved_information: list[str] = Field(default_factory=list)

    overall_summary: str = ""


class ProposalAnalysisRequest(BaseModel):
    rubric_id: int = Field(gt=0)


class ProposalAnalysisResponse(BaseModel):
    id: int
    proposal_document_id: int
    rubric_id: int

    proposal_filename: str
    rubric_title: str

    analysis_status: str

    analysis: ProposalAnalysisResult | None = None

    model_name: str | None = None
    error_message: str | None = None

    created_at: datetime
    analyzed_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
