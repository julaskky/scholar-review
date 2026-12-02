
import httpx

from app.core.config import settings
from app.schemas.rubrics import RubricAnalysisResult


SYSTEM_PROMPT = """
You are an academic research proposal rubric analysis assistant.

Inspect the institutional reviewer template and identify its actual structure.

RULES:
1. Extract only information explicitly present in the template.
2. Never invent criteria, requirements, fields, scores or thresholds.
3. Identify student information fields separately from reviewer information fields.
4. Identify every distinct proposal evaluation criterion.
5. Identify whether each criterion expects YES/NO, a score, text or an unknown response.
6. Identify criteria requiring comments.
7. Extract mandatory requirements such as title word limits, similarity thresholds,
   formatting rules and required sections only when explicitly stated.
8. Preserve the meaning of the original wording.
9. Return empty lists when information is absent.
10. Return valid JSON only.

Required JSON structure:

{
  "rubric_title": "string",
  "student_fields": ["string"],
  "reviewer_fields": ["string"],
  "criteria": [
    {
      "criterion": "string",
      "description": "string",
      "response_type": "yes_no",
      "requires_comment": true,
      "required": true
    }
  ],
  "mandatory_requirements": [
    {
      "requirement": "string",
      "category": "general",
      "value": null
    }
  ]
}

Allowed response_type values:
yes_no, score, text, unknown.

Do not include Markdown code fences.
"""


async def analyze_template_text(
    template_text: str,
) -> RubricAnalysisResult:

    url = f"{settings.ollama_base_url.rstrip('/')}/api/chat"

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
                "content": (
                    "Analyze the following institutional reviewer template.\n\n"
                    "TEMPLATE CONTENT:\n"
                    f"{template_text}"
                ),
            },
        ],
        "options": {
            "temperature": 0,
            "num_ctx": 8192,
            "num_predict": 2048,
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
            response = await client.post(url, json=payload)
            response.raise_for_status()

    except httpx.TimeoutException as exc:
        raise RuntimeError(
            f"Ollama exceeded the configured "
            f"{settings.ollama_timeout_seconds}-second timeout. "
            "The local model may need more processing time."
        ) from exc

    except httpx.ConnectError as exc:
        raise RuntimeError(
            "Cannot connect to Ollama. Confirm that Ollama is running "
            "at the configured address."
        ) from exc

    except httpx.HTTPStatusError as exc:
        raise RuntimeError(
            f"Ollama returned HTTP {exc.response.status_code}: "
            f"{exc.response.text[:500]}"
        ) from exc

    try:
        data = response.json()
        content = data["message"]["content"]

        result = RubricAnalysisResult.model_validate_json(content)

        if not result.criteria and not result.student_fields and not result.reviewer_fields:
            raise ValueError(
                "The model did not identify any rubric fields or criteria."
            )

        return result

    except (KeyError, TypeError, ValueError) as exc:
        raise RuntimeError(
            f"Ollama returned an invalid or incomplete rubric response: {exc}"
        ) from exc
