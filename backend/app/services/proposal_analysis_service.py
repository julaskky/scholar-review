import json

import httpx

from app.core.config import settings
from app.schemas.proposal_analysis import ProposalAnalysisResult


SYSTEM_PROMPT = """
You are an academic research proposal analysis assistant.

Your task is to analyse a student's research proposal and return a
strictly structured JSON representation of what is actually present
in the document.

IMPORTANT RULES:

1. Do not invent information.
2. Do not infer specific facts that are not supported by the proposal.
3. If a section is absent, mark it as absent.
4. If information is unclear, place it in unresolved_information.
5. Do not score the proposal.
6. Do not decide whether a rubric criterion passes or fails.
7. Do not rewrite the student's proposal.
8. Preserve the meaning of the student's content.
9. Summaries must be concise and evidence-based.
10. Distinguish between information explicitly stated in the proposal
    and information that is merely implied.
11. Do not manufacture research questions, objectives, datasets,
    methods, citations, results, supervisors, Turnitin scores, or
    other academic details.
12. References should only be reported as present when references or
    a bibliography are actually visible in the supplied document.
13. sections_missing should contain genuinely absent or clearly
    unidentifiable sections, not sections that merely use a different
    heading.
14. academic_strengths and potential_weaknesses must be based only
    on the supplied proposal.
15. The rubric is provided as context so you understand the review
    context, but you are NOT evaluating the rubric criteria yet.

Return ONLY valid JSON matching the requested schema.
"""


def _build_user_prompt(
    proposal_text: str,
    rubric_title: str,
    rubric_criteria: list[dict],
    mandatory_requirements: list[dict],
) -> str:
    rubric_context = {
        "rubric_title": rubric_title,
        "criteria": rubric_criteria,
        "mandatory_requirements": mandatory_requirements,
    }

    return f"""
Analyse the following student research proposal.

RUBRIC CONTEXT
--------------
{json.dumps(rubric_context, ensure_ascii=False, indent=2)}

STUDENT PROPOSAL
----------------
{proposal_text}

Return JSON with exactly these top-level fields:

{{
  "research_title": "",
  "abstract": "",
  "background": {{
    "section_name": "Background",
    "present": false,
    "summary": "",
    "evidence": ""
  }},
  "problem_statement": {{
    "section_name": "Problem Statement",
    "present": false,
    "summary": "",
    "evidence": ""
  }},
  "research_gap": {{
    "section_name": "Research Gap",
    "present": false,
    "summary": "",
    "evidence": ""
  }},
  "aim": {{
    "section_name": "Research Aim",
    "present": false,
    "summary": "",
    "evidence": ""
  }},
  "objectives": [],
  "research_questions": [],
  "hypotheses": [],
  "literature_review": {{
    "section_name": "Literature Review",
    "present": false,
    "summary": "",
    "evidence": ""
  }},
  "methodology": {{
    "section_name": "Methodology",
    "present": false,
    "summary": "",
    "evidence": ""
  }},
  "research_design": "",
  "study_population_or_data": "",
  "data_collection": "",
  "proposed_methods": [],
  "evaluation_strategy": "",
  "expected_contributions": [],
  "expected_outputs": [],
  "ethical_considerations": "",
  "limitations": [],
  "references_present": false,
  "reference_observations": "",
  "sections_found": [],
  "sections_missing": [],
  "academic_strengths": [],
  "potential_weaknesses": [],
  "unresolved_information": [],
  "overall_summary": ""
}}
"""


async def analyze_proposal(
    proposal_text: str,
    rubric_title: str,
    rubric_criteria: list[dict],
    mandatory_requirements: list[dict],
) -> ProposalAnalysisResult:
    if not proposal_text.strip():
        raise ValueError("The proposal does not contain extractable text.")

    prompt = _build_user_prompt(
        proposal_text=proposal_text,
        rubric_title=rubric_title,
        rubric_criteria=rubric_criteria,
        mandatory_requirements=mandatory_requirements,
    )

    payload = {
        "model": settings.ollama_model,
        "stream": False,
        "format": "json",
        "keep_alive": "10m",
        "messages": [
            {
                "role": "system",
                "content": SYSTEM_PROMPT,
            },
            {
                "role": "user",
                "content": prompt,
            },
        ],
        "options": {
            "temperature": 0,
            "num_ctx": 8192,
            "num_predict": 3000,
        },
    }

    timeout = httpx.Timeout(
        connect=20.0,
        read=settings.ollama_timeout_seconds,
        write=30.0,
        pool=20.0,
    )

    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            response = await client.post(
                f"{settings.ollama_base_url.rstrip('/')}/api/chat",
                json=payload,
            )

    except httpx.TimeoutException as exc:
        raise RuntimeError(
            "Ollama took too long to analyze the proposal."
        ) from exc

    except httpx.ConnectError as exc:
        raise RuntimeError(
            "Unable to connect to Ollama. Make sure Ollama is running."
        ) from exc

    except httpx.RequestError as exc:
        raise RuntimeError(
            f"Unable to communicate with Ollama: {exc}"
        ) from exc

    if response.status_code >= 400:
        detail = response.text[:1000]
        raise RuntimeError(
            f"Ollama returned HTTP {response.status_code}: {detail}"
        )

    try:
        data = response.json()
        content = data.get("message", {}).get("content", "")

        if not content:
            raise ValueError("Ollama returned an empty analysis.")

        parsed = ProposalAnalysisResult.model_validate_json(content)

    except (ValueError, TypeError, json.JSONDecodeError) as exc:
        raise RuntimeError(
            "Ollama returned invalid structured proposal analysis."
        ) from exc

    if not parsed.research_title and not parsed.overall_summary:
        raise RuntimeError(
            "Ollama returned an empty proposal analysis."
        )

    return parsed
