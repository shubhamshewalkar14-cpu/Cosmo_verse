from fastapi import APIRouter
from app.schemas import AssistantChatRequest, AssistantChatResponse
from app.services.gemini_service import generate_chat_reply

router = APIRouter(prefix="/api/assistant", tags=["assistant"])


@router.post("/chat", response_model=AssistantChatResponse)
async def chat(payload: AssistantChatRequest):
    reply, source = await generate_chat_reply(payload.message, payload.context or "", payload.history)
    return AssistantChatResponse(reply=reply, source=source)
