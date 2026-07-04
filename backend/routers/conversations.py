from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from sqlalchemy.orm import selectinload
from typing import List
from datetime import datetime, timezone

from backend.database import get_db
from backend.models.user import User
from backend.models.conversation import Conversation, Message
from backend.models.prompt import Prompt
from backend.schemas.conversation import (
    ConversationCreate,
    ConversationOut,
    ConversationDetail,
    SendMessageRequest,
    MessageOut,
)
from backend.auth import get_current_user
from backend.services.conversation_orchestrator import process_message

router = APIRouter(prefix="/conversations", tags=["Conversations"])


@router.get("/", response_model=List[ConversationOut])
async def list_conversations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Conversation)
        .where(Conversation.user_id == current_user.user_id)
        .order_by(desc(Conversation.updated_at))
        .limit(50)
    )
    return [ConversationOut.model_validate(c) for c in result.scalars().all()]


@router.post("/", response_model=ConversationOut)
async def create_conversation(
    data: ConversationCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    conv = Conversation(
        user_id=current_user.user_id,
        title=data.title or "New Conversation",
    )
    db.add(conv)
    await db.commit()
    await db.refresh(conv)
    return ConversationOut.model_validate(conv)


@router.get("/{conversation_id}", response_model=ConversationDetail)
async def get_conversation(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Conversation)
        .options(selectinload(Conversation.messages))
        .where(
            Conversation.conversation_id == conversation_id,
            Conversation.user_id == current_user.user_id,
        )
    )
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return ConversationDetail.model_validate(conv)


@router.delete("/{conversation_id}")
async def delete_conversation(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Conversation).where(
            Conversation.conversation_id == conversation_id,
            Conversation.user_id == current_user.user_id,
        )
    )
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    await db.delete(conv)
    await db.commit()
    return {"message": "Conversation deleted"}


@router.post("/chat", response_model=dict)
async def send_message(
    data: SendMessageRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Main chat endpoint — handles the full AI pipeline.
    Creates a new conversation if conversation_id is None.
    """
    # Get or create conversation
    if data.conversation_id:
        result = await db.execute(
            select(Conversation)
            .options(selectinload(Conversation.messages))
            .where(
                Conversation.conversation_id == data.conversation_id,
                Conversation.user_id == current_user.user_id,
            )
        )
        conv = result.scalar_one_or_none()
        if not conv:
            raise HTTPException(status_code=404, detail="Conversation not found")
    else:
        # Create new conversation with title from first message
        title = data.content[:60] + "..." if len(data.content) > 60 else data.content
        conv = Conversation(
            user_id=current_user.user_id,
            title=title,
        )
        db.add(conv)
        await db.flush()
        await db.refresh(conv)
        conv.messages = []

    # Save user message
    user_msg = Message(
        conversation_id=conv.conversation_id,
        role="user",
        content=data.content,
        message_type="chat",
    )
    db.add(user_msg)
    await db.flush()

    # Build conversation history for the orchestrator
    history = [
        {"role": m.role, "content": m.content}
        for m in conv.messages
    ] + [{"role": "user", "content": data.content}]

    # Count clarification rounds
    clarification_round = sum(
        1 for m in conv.messages if m.message_type == "clarification" and m.role == "assistant"
    )

    # Process through AI pipeline
    try:
        result_data = await process_message(
            user_message=data.content,
            conversation_history=history,
            clarification_round=clarification_round,
        )
    except ValueError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI processing error: {str(e)}")

    # Save assistant message
    assistant_msg = Message(
        conversation_id=conv.conversation_id,
        role="assistant",
        content=result_data["content"],
        message_type=result_data["type"],
    )
    db.add(assistant_msg)

    # Update conversation metadata
    conv.updated_at = datetime.now(timezone.utc)
    if result_data.get("intent"):
        conv.intent = result_data["intent"]
    if result_data.get("strategy"):
        conv.strategy = result_data["strategy"]

    # If prompts were generated, save them
    saved_prompt_id = None
    if result_data["type"] == "prompt_output" and result_data.get("variants"):
        # Get original task (first user message)
        original_task = next(
            (m.content for m in conv.messages if m.role == "user"),
            data.content,
        )
        prompt = Prompt(
            user_id=current_user.user_id,
            conversation_id=conv.conversation_id,
            original_input=original_task,
            intent=result_data.get("intent"),
            strategy=result_data.get("strategy"),
            variants=result_data["variants"],
            prompt_type="plain",
        )
        db.add(prompt)
        await db.flush()
        saved_prompt_id = prompt.prompt_id

    await db.commit()

    return {
        "conversation_id": conv.conversation_id,
        "message": MessageOut.model_validate(assistant_msg),
        "type": result_data["type"],
        "intent": result_data.get("intent"),
        "strategy": result_data.get("strategy"),
        "variants": result_data.get("variants"),
        "prompt_id": saved_prompt_id,
    }
