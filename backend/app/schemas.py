from typing import List, Optional
from pydantic import BaseModel, Field


class ChatHistoryItem(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., max_length=4000)


class AssistantChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    context: Optional[str] = Field(default="", max_length=200)
    history: List[ChatHistoryItem] = Field(default_factory=list)


class AssistantChatResponse(BaseModel):
    reply: str
    source: str  # "gemini" | "offline-knowledge"


class BookmarkCreate(BaseModel):
    user_id: str = Field(default="guest", max_length=120)
    object_id: str = Field(..., min_length=1, max_length=120)
    object_name: str = Field(..., min_length=1, max_length=200)
    category: str = Field(default="planet", max_length=80)


class QuizResultCreate(BaseModel):
    user_id: str = Field(default="guest", max_length=120)
    quiz_id: str = Field(..., min_length=1, max_length=120)
    score: int = Field(..., ge=0)
    total: int = Field(..., ge=1)
