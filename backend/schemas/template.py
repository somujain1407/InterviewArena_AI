from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class TemplateCreate(BaseModel):
    title: str
    category: str  # research / coding / writing / analysis / planning / data / creative
    content: str
    description: Optional[str] = None


class TemplateUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    content: Optional[str] = None
    description: Optional[str] = None


class TemplateOut(BaseModel):
    template_id: str
    title: str
    category: str
    content: str
    description: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
