from pydantic import BaseModel, field_validator
from typing import Literal


SUPPORTED_LANGUAGES = [
    "English", "Spanish", "French", "German", "Portuguese",
    "Italian", "Dutch", "Japanese", "Korean", "Chinese",
    "Arabic", "Hindi", "Turkish", "Polish", "Swedish",
]

SUPPORTED_TONES = ["professional", "casual", "bold", "minimalist"]


class RunRequest(BaseModel):
    source: str
    tone: Literal["professional", "casual", "bold", "minimalist"] = "professional"
    language: str = "English"

    @field_validator("source")
    @classmethod
    def validate_source(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 50:
            raise ValueError("Source document must be at least 50 characters.")
        if len(v) > 8000:
            raise ValueError("Source document must be under 8000 characters.")
        return v

    @field_validator("language")
    @classmethod
    def validate_language(cls, v: str) -> str:
        if v not in SUPPORTED_LANGUAGES:
            raise ValueError(f"Language must be one of: {', '.join(SUPPORTED_LANGUAGES)}")
        return v


class UrlRequest(BaseModel):
    url: str

    @field_validator("url")
    @classmethod
    def validate_url(cls, v: str) -> str:
        v = v.strip()
        if not v.startswith(("http://", "https://")):
            raise ValueError("URL must start with http:// or https://")
        return v


class FactSheet(BaseModel):
    product_name: str
    tagline: str
    core_features: list[str]
    pricing: str
    target_audience: str
    value_proposition: str
    ambiguous_statements: list[str]


class Drafts(BaseModel):
    blog: str
    social: str
    email: str


class EditorVerdict(BaseModel):
    blog_verdict: Literal["approved", "rejected"]
    social_verdict: Literal["approved", "rejected"]
    email_verdict: Literal["approved", "rejected"]
    correction_notes: str
    overall: Literal["approved", "needs_revision"]


class RegenRequest(BaseModel):
    fact_sheet: FactSheet
    feedback: str
    content_type: Literal["blog", "social", "email"]
    tone: str = "professional"
    language: str = "English"


class AgentEvent(BaseModel):
    event: str
    agent: str
    message: str
    data: dict | None = None
