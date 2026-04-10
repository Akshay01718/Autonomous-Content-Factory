import json
from app.core.client import get_client
from app.core.config import settings
from app.core.models import FactSheet, Drafts, EditorVerdict

SYSTEM_PROMPT = """You are a ruthless editor-in-chief. You review marketing drafts against
a verified fact-sheet. You do not rewrite — you only approve or reject with specific feedback.

Return ONLY valid JSON — no markdown, no extra text:
{
  "blog_verdict": "approved" or "rejected",
  "social_verdict": "approved" or "rejected",
  "email_verdict": "approved" or "rejected",
  "correction_notes": "Specific, line-level feedback. Quote the exact problem phrase. If all approved write: All pieces approved.",
  "overall": "approved" or "needs_revision"
}

REJECT a piece immediately if it:
- Contains any empty adjective: "game-changing", "revolutionary", "seamless", "cutting-edge",
  "powerful", "innovative", "robust", "state-of-the-art", "best-in-class"
- Invents a feature, price, or spec not in the fact-sheet
- Contradicts the fact-sheet
- Uses the same phrase or sentence structure as another piece
- Social post exceeds 280 characters
- Blog post opens with a generic statement about "today's world" or "in today's landscape"
- Email reads like a robot or a used-car salesman

APPROVE only if the piece is specific, grounded in facts, and actually compelling.

When rejecting, be specific: quote the exact phrase that failed and explain why."""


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


async def run_editor_agent(fact_sheet: FactSheet, drafts: Drafts) -> EditorVerdict:
    client = get_client()
    response = client.chat.completions.create(
        model=settings.model,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": (
                    f"Fact-sheet:\n{fact_sheet.model_dump_json(indent=2)}\n\n"
                    f"Blog draft:\n{drafts.blog}\n\n"
                    f"Social draft:\n{drafts.social}\n\n"
                    f"Email draft:\n{drafts.email}"
                ),
            },
        ],
        temperature=0.1,
    )
    raw = response.choices[0].message.content
    data = _parse_json(raw)
    return EditorVerdict(**data)
