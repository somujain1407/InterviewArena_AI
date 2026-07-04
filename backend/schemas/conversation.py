from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class MessageOut(BaseModel):
    message_id: str
    role: str
    content: str
    message_type: str
    timestamp: datetime

    model_config = {"from_attributes": True}


class ConversationCreate(BaseModel):
    title: Optional[str] = "New Conversation"


class ConversationOut(BaseModel):
    conversation_id: str
    title: str
    intent: Optional[str] = None
    strategy: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ConversationDetail(ConversationOut):
    messages: List[MessageOut] = []


class SendMessageRequest(BaseModel):
    content: str
    conversation_id: Optional[str] = None  # None = start new conversation
