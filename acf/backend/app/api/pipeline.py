import json
import asyncio
import httpx
from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from slowapi import Limiter
from slowapi.util import get_remote_address
from app.core.models import RunRequest, RegenRequest, UrlRequest
from app.agents.research import run_research_agent
from app.agents.copywriter import run_copywriter_agent, run_regen_agent
from app.agents.editor import run_editor_agent

router = APIRouter(prefix="/api/pipeline", tags=["pipeline"])
limiter = Limiter(key_func=get_remote_address)


def sse(event: str, agent: str, message: str, data: dict | None = None) -> str:
    payload = {"event": event, "agent": agent, "message": message}
    if data:
        payload["data"] = data
    return f"data: {json.dumps(payload)}\n\n"


async def run_pipeline(source: str, tone: str, language: str):
    try:
        # ── Research Agent ──────────────────────────────────────────
        yield sse("log", "Research Agent", "Reading source document and extracting facts...")
        await asyncio.sleep(0.05)

        try:
            fact_sheet = await run_research_agent(source)
        except Exception as e:
            yield sse("error", "Research Agent", f"Failed to extract facts: {str(e)}")
            return

        yield sse("log", "Research Agent", f"Product identified: {fact_sheet.product_name}")
        yield sse("log", "Research Agent", f"Value proposition: {fact_sheet.value_proposition[:80]}...")

        if fact_sheet.ambiguous_statements:
            for flag in fact_sheet.ambiguous_statements:
                yield sse("log", "Research Agent", f"⚠ Flagged: {flag}")

        yield sse(
            "fact_sheet",
            "Research Agent",
            "Fact-sheet compiled. Passing to Copywriter Agent.",
            {"fact_sheet": fact_sheet.model_dump()},
        )
        await asyncio.sleep(0.05)

        # ── Copywriter Agent ────────────────────────────────────────
        yield sse("log", "Copywriter Agent", f"Generating content — tone: {tone}, language: {language}...")
        await asyncio.sleep(0.05)

        try:
            drafts = await run_copywriter_agent(fact_sheet, tone=tone, language=language)
        except Exception as e:
            yield sse("error", "Copywriter Agent", f"Failed to generate drafts: {str(e)}")
            return

        yield sse("log", "Copywriter Agent", "Blog post complete.")
        yield sse("log", "Copywriter Agent", "Social thread complete.")
        yield sse("log", "Copywriter Agent", "Email teaser complete.")
        yield sse(
            "drafts",
            "Copywriter Agent",
            "All drafts ready. Passing to Editor Agent for review.",
            {"drafts": drafts.model_dump()},
        )
        await asyncio.sleep(0.05)

        # ── Editor Agent ────────────────────────────────────────────
        yield sse("log", "Editor Agent", "Running hallucination check and tone audit...")
        await asyncio.sleep(0.05)

        try:
            verdict = await run_editor_agent(fact_sheet, drafts)
        except Exception as e:
            yield sse("error", "Editor Agent", f"Failed to review drafts: {str(e)}")
            return

        for content_type in ["blog", "social", "email"]:
            v = getattr(verdict, f"{content_type}_verdict")
            icon = "✓" if v == "approved" else "✗"
            yield sse("log", "Editor Agent", f"{icon} {content_type.capitalize()}: {v}")

        if verdict.correction_notes != "All pieces approved.":
            yield sse("log", "Editor Agent", f"Correction note: {verdict.correction_notes[:120]}...")

        yield sse(
            "verdict",
            "Editor Agent",
            "Review complete.",
            {"verdict": verdict.model_dump()},
        )
        yield sse("done", "System", "Pipeline complete.")

    except Exception as e:
        yield sse("error", "System", f"Unexpected error: {str(e)}")


@router.post("/run")
@limiter.limit("10/minute")
async def run_endpoint(request: Request, body: RunRequest):
    return StreamingResponse(
        run_pipeline(body.source, body.tone, body.language),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.post("/fetch-url")
@limiter.limit("10/minute")
async def fetch_url(request: Request, body: UrlRequest):
    """Fetch text content from a URL so users can paste a link instead of text."""
    try:
        async with httpx.AsyncClient(timeout=10.0, follow_redirects=True) as client:
            resp = await client.get(body.url, headers={"User-Agent": "Mozilla/5.0"})
            resp.raise_for_status()
            content_type = resp.headers.get("content-type", "")
            if "text/html" in content_type:
                # Strip HTML tags simply
                import re
                text = re.sub(r"<style[^>]*>.*?</style>", "", resp.text, flags=re.DOTALL)
                text = re.sub(r"<script[^>]*>.*?</script>", "", text, flags=re.DOTALL)
                text = re.sub(r"<[^>]+>", " ", text)
                text = re.sub(r"\s+", " ", text).strip()
                text = text[:6000]
            else:
                text = resp.text[:6000]
            if len(text) < 50:
                return {"ok": False, "error": "Could not extract enough text from this URL."}
            return {"ok": True, "text": text}
    except httpx.TimeoutException:
        return {"ok": False, "error": "Request timed out. Try copying the text manually."}
    except Exception as e:
        return {"ok": False, "error": f"Could not fetch URL: {str(e)}"}


@router.post("/regen")
@limiter.limit("20/minute")
async def regen_endpoint(request: Request, body: RegenRequest):
    try:
        revised = await run_regen_agent(
            body.fact_sheet, body.feedback, body.content_type,
            tone=body.tone, language=body.language,
        )
        return {"ok": True, "content": revised}
    except Exception as e:
        return {"ok": False, "error": str(e)}
