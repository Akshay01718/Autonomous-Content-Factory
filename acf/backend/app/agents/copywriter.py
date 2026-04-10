import json
from app.core.client import get_client
from app.core.config import settings
from app.core.models import FactSheet, Drafts

TONE_GUIDES = {
    "professional": "authoritative, precise, trustworthy. Use complete sentences. No slang. Readers are busy decision-makers.",
    "casual":       "warm, conversational, like a smart friend explaining something. Contractions allowed. Keep it human.",
    "bold":         "punchy, direct, confident. Short sentences. Strong verbs. Challenge assumptions. No hedging.",
    "minimalist":   "stripped down. Every word earns its place. No adjectives unless they carry meaning. Say more with less.",
}

SYSTEM_PROMPT_TEMPLATE = """You are an expert marketing copywriter. You write content that is
specific, compelling, and grounded in facts — never generic.

Tone: {tone_guide}
Output language: {language}. Write ALL content in {language}, regardless of the input language.

Return ONLY valid JSON — no markdown fences, no extra text:
{{
  "blog": "...",
  "social": "...",
  "email": "..."
}}

BLOG (500 words, {tone} tone):
- Open with a specific problem the target audience faces — not a generic statement
- Use the product's actual feature names, not paraphrases
- The value proposition must appear in the first 100 words
- Close with a specific CTA that references pricing
- Paragraphs only, no bullet points

SOCIAL (exactly 5 posts, separated by ---POST---):
- Each post is self-contained and under 280 characters
- Post 1: hook — a bold statement or question
- Post 2: problem the product solves
- Post 3: one specific standout feature with a real detail
- Post 4: pricing and accessibility
- Post 5: CTA with urgency
- No hashtags unless they add meaning

EMAIL (one tight paragraph):
- Open with the problem, pivot to the solution by sentence 2
- Name one specific feature with a real detail
- End with a single clear CTA
- Formal but warm — not a robot, not a salesperson

RULES (enforced by the Editor Agent — violations will be rejected):
- Never write "game-changing", "revolutionary", "seamless", "cutting-edge", "powerful", "innovative", or any other empty adjective
- Never invent features, specs, or prices not in the fact-sheet
- Never repeat the same sentence structure across pieces"""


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


async def run_copywriter_agent(
    fact_sheet: FactSheet,
    tone: str = "professional",
    language: str = "English",
) -> Drafts:
    client = get_client()
    system = SYSTEM_PROMPT_TEMPLATE.format(
        tone=tone,
        tone_guide=TONE_GUIDES.get(tone, TONE_GUIDES["professional"]),
        language=language,
    )
    response = client.chat.completions.create(
        model=settings.model,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": f"Fact-sheet:\n\n{fact_sheet.model_dump_json(indent=2)}"},
        ],
        temperature=0.7,
    )
    raw = response.choices[0].message.content
    data = _parse_json(raw)
    return Drafts(**data)


async def run_regen_agent(
    fact_sheet: FactSheet,
    feedback: str,
    content_type: str,
    tone: str = "professional",
    language: str = "English",
) -> str:
    client = get_client()
    type_instructions = {
        "blog":   "a 500-word blog post following the original format rules",
        "social": "exactly 5 social media posts separated by ---POST---. Each under 280 characters.",
        "email":  "a single paragraph email teaser with a clear CTA",
    }
    tone_guide = TONE_GUIDES.get(tone, TONE_GUIDES["professional"])
    response = client.chat.completions.create(
        model=settings.model,
        messages=[
            {
                "role": "system",
                "content": (
                    f"You are a copywriter revising content based on editor feedback.\n"
                    f"Tone: {tone_guide}\n"
                    f"Language: {language}. Write ALL content in {language}.\n"
                    f"Return ONLY the raw revised content — no JSON, no labels, no markdown.\n"
                    f"Never use empty adjectives like 'game-changing' or 'revolutionary'.\n"
                    f"Never invent facts not in the fact-sheet."
                ),
            },
            {
                "role": "user",
                "content": (
                    f"Fact-sheet:\n{fact_sheet.model_dump_json(indent=2)}\n\n"
                    f"Editor feedback:\n{feedback}\n\n"
                    f"Rewrite: {type_instructions[content_type]}"
                ),
            },
        ],
        temperature=0.7,
    )
    return response.choices[0].message.content.strip()
