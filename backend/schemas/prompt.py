from pydantic import BaseModel
from datetime import datetime
from typing import Optional, Dict


class PromptVariants(BaseModel):
    short: str
    detailed: str
    expert: str


class PromptOut(BaseModel):
    prompt_id: str
    original_input: str
    intent: Optional[str] = None
    strategy: Optional[str] = None
    variants: Optional[Dict] = None
    prompt_type: str
    is_saved: str
    created_at: datetime

    model_config = {"from_attributes": True}


class SavePromptRequest(BaseModel):
    prompt_id: str


class ExportFormat(BaseModel):
    prompt_id: str
    format: str = "plain"  # plain | json | xml


class FeedbackCreate(BaseModel):
    prompt_id: str
    rating: int           # 1–5
    comment: Optional[str] = None


class FeedbackOut(BaseModel):
    feedback_id: str
    prompt_id: str
    rating: int
    comment: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}
