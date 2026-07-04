from sqlalchemy import Column, String, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import uuid

from backend.database import Base


class Prompt(Base):
    __tablename__ = "prompts"

    prompt_id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.user_id"), nullable=False)
    conversation_id = Column(String, ForeignKey("conversations.conversation_id"), nullable=True)

    original_input = Column(Text, nullable=False)
    intent = Column(String(100), nullable=True)        # research / coding / writing / etc.
    strategy = Column(String(100), nullable=True)      # role-based / structured / etc.

    # Three output variants stored as JSON
    variants = Column(JSON, nullable=True)
    # {"short": "...", "detailed": "...", "expert": "..."}

    prompt_type = Column(String(50), default="plain")  # plain / json / xml / template
    is_saved = Column(String(5), default="false")
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="prompts")
    conversation = relationship("Conversation", back_populates="prompts")
    feedback = relationship("Feedback", back_populates="prompt", cascade="all, delete-orphan")
