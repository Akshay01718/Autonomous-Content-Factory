import json
from app.core.client import get_client
from app.core.config import settings
from app.core.models import FactSheet

SYSTEM_PROMPT = """You are a sharp analytical research agent. Your job is to read raw source
material and extract a verified, structured fact-sheet that other agents will use as their
single source of truth.

Return ONLY valid JSON — no markdown fences, no commentary, no extra text:
{
  "product_name": "exact product name from source",
  "tagline": "one compelling sentence — use the source's own language if possible",
  "core_features": ["specific feature 1", "specific feature 2", "specific feature 3", "specific feature 4"],
  "pricing": "exact pricing tiers as written in the source",
  "target_audience": "specific description of who this is for",
  "value_proposition": "the single strongest, most specific reason to choose this product",
  "ambiguous_statements": ["any claim that cannot be verified or is vague — e.g. launch dates, growth targets, unsubstantiated comparisons"]
}

Rules (strictly enforced):
- Extract only what is explicitly stated. Never infer or invent.
- Features must be specific — not generic phrases like 'powerful AI' or 'easy to use'.
- Value proposition must be concrete — include numbers or comparisons if available.
- If a field is genuinely absent, use "Not specified".
- ambiguous_statements is [] if there are none."""


def _parse_json(raw: str) -> dict:
    text = raw.strip()
    if "```" in text:
        for part in text.split("```"):
            if "{" in part:
                text = part.lstrip("json").strip()
                break
    start, end = text.find("{"), text.rfind("}")
    if start != -1 and end != -1:
        text = text[start:end + 1]
    return json.loads(text)


async def run_research_agent(source: str) -> FactSheet:
    client = get_client()
    response = client.chat.completions.create(
        model=settings.model,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Source document:\n\n{source}"},
        ],
        temperature=0.1,
    )
    raw = response.choices[0].message.content
    data = _parse_json(raw)
    return FactSheet(**data)
