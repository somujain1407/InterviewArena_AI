from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import List

from backend.database import get_db
from backend.models.user import User
from backend.models.prompt import Prompt
from backend.models.feedback import Feedback
from backend.schemas.prompt import PromptOut, FeedbackCreate, FeedbackOut, ExportFormat
from backend.auth import get_current_user
from backend.services.prompt_builder import format_as_json, format_as_xml

router = APIRouter(prefix="/prompts", tags=["Prompts"])


@router.get("/", response_model=List[PromptOut])
async def list_prompts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    saved_only: bool = False,
):
    query = select(Prompt).where(Prompt.user_id == current_user.user_id)
    if saved_only:
        query = query.where(Prompt.is_saved == "true")
    query = query.order_by(desc(Prompt.created_at)).limit(100)
    result = await db.execute(query)
    return [PromptOut.model_validate(p) for p in result.scalars().all()]


@router.get("/{prompt_id}", response_model=PromptOut)
async def get_prompt(
    prompt_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Prompt).where(
            Prompt.prompt_id == prompt_id,
            Prompt.user_id == current_user.user_id,
        )
    )
    prompt = result.scalar_one_or_none()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")
    return PromptOut.model_validate(prompt)


@router.post("/{prompt_id}/save")
async def save_prompt(
    prompt_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Prompt).where(
            Prompt.prompt_id == prompt_id,
            Prompt.user_id == current_user.user_id,
        )
    )
    prompt = result.scalar_one_or_none()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")

    prompt.is_saved = "true" if prompt.is_saved == "false" else "false"
    await db.commit()
    return {"saved": prompt.is_saved == "true", "prompt_id": prompt_id}


@router.delete("/{prompt_id}")
async def delete_prompt(
    prompt_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Prompt).where(
            Prompt.prompt_id == prompt_id,
            Prompt.user_id == current_user.user_id,
        )
    )
    prompt = result.scalar_one_or_none()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")
    await db.delete(prompt)
    await db.commit()
    return {"message": "Prompt deleted"}


@router.post("/{prompt_id}/export")
async def export_prompt(
    prompt_id: str,
    data: ExportFormat,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Prompt).where(
            Prompt.prompt_id == prompt_id,
            Prompt.user_id == current_user.user_id,
        )
    )
    prompt = result.scalar_one_or_none()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")

    variants = prompt.variants or {}

    if data.format == "json":
        content = format_as_json(variants, prompt.intent or "", prompt.strategy or "")
        return PlainTextResponse(content=content, media_type="application/json")
    elif data.format == "xml":
        content = format_as_xml(variants, prompt.intent or "", prompt.strategy or "")
        return PlainTextResponse(content=content, media_type="application/xml")
    else:
        # Plain text — return all three variants
        lines = [
            f"=== SHORT PROMPT ===\n{variants.get('short', '')}",
            f"\n=== DETAILED PROMPT ===\n{variants.get('detailed', '')}",
            f"\n=== EXPERT PROMPT ===\n{variants.get('expert', '')}",
        ]
        return PlainTextResponse(content="\n".join(lines), media_type="text/plain")


@router.post("/feedback", response_model=FeedbackOut)
async def submit_feedback(
    data: FeedbackCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not 1 <= data.rating <= 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")

    # Verify the prompt belongs to this user
    result = await db.execute(
        select(Prompt).where(
            Prompt.prompt_id == data.prompt_id,
            Prompt.user_id == current_user.user_id,
        )
    )
    prompt = result.scalar_one_or_none()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")

    feedback = Feedback(
        prompt_id=data.prompt_id,
        rating=data.rating,
        comment=data.comment,
    )
    db.add(feedback)
    await db.commit()
    await db.refresh(feedback)
    return FeedbackOut.model_validate(feedback)
