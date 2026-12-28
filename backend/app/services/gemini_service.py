"""Gemini AI astronomy tutor service with strict backend key handling."""

import logging
from typing import List
from app.config import get_settings
from app.data.catalog import offline_assistant_reply
from app.schemas import ChatHistoryItem

logger = logging.getLogger("cosmoverse.gemini")

SYSTEM_PROMPT = (
    "You are Cosmo AI, an accurate, encouraging astrophysics tutor inside CosmoVerse – Virtual Space Explorer. "
    "Explain planets, stars, galaxies, black holes, orbital mechanics, and space missions (including NASA, ESA, JPL, and ISRO). "
    "Never invent live telemetry, unverified future astronomical events, or pretend approximate shader visualizations are exact GR simulations."
)


async def generate_chat_reply(message: str, context: str, history: List[ChatHistoryItem]) -> tuple[str, str]:
    settings = get_settings()
    if not settings.gemini_api_key:
        return offline_assistant_reply(message, context), "offline-knowledge"

    try:
        import google.generativeai as genai  # type: ignore

        genai.configure(api_key=settings.gemini_api_key)
        model = genai.GenerativeModel("gemini-1.5-flash", system_instruction=SYSTEM_PROMPT)
        formatted_history = "\n".join(f"{h.role.upper()}: {h.content}" for h in history[-6:])
        prompt = (
            f"Current exploration context: {context or 'General Universe'}\n"
            f"{formatted_history}\nUSER: {message}"
        )
        response = await model.generate_content_async(
            prompt, request_options={"timeout": 12, "retry": None}
        )
        text = getattr(response, "text", "").strip()
        if text:
            return text, "gemini"
    except Exception as exc:
        logger.warning("Gemini API call failed, falling back offline: %s", type(exc).__name__)

    return offline_assistant_reply(message, context), "offline-knowledge"
