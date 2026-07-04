from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import List
from datetime import datetime, timezone

from backend.database import get_db
from backend.models.user import User
from backend.models.template import Template
from backend.schemas.template import TemplateCreate, TemplateUpdate, TemplateOut
from backend.auth import get_current_user

router = APIRouter(prefix="/templates", tags=["Templates"])

VALID_CATEGORIES = [
    "research", "coding", "writing", "analysis",
    "planning", "data", "creative", "business", "education", "general",
]


@router.get("/", response_model=List[TemplateOut])
async def list_templates(
    category: str = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(Template).where(Template.user_id == current_user.user_id)
    if category:
        query = query.where(Template.category == category)
    query = query.order_by(desc(Template.created_at))
    result = await db.execute(query)
    return [TemplateOut.model_validate(t) for t in result.scalars().all()]


@router.post("/", response_model=TemplateOut, status_code=201)
async def create_template(
    data: TemplateCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if data.category not in VALID_CATEGORIES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid category. Choose from: {', '.join(VALID_CATEGORIES)}",
        )
    template = Template(
        user_id=current_user.user_id,
        title=data.title,
        category=data.category,
        content=data.content,
        description=data.description,
    )
    db.add(template)
    await db.commit()
    await db.refresh(template)
    return TemplateOut.model_validate(template)


@router.get("/{template_id}", response_model=TemplateOut)
async def get_template(
    template_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Template).where(
            Template.template_id == template_id,
            Template.user_id == current_user.user_id,
        )
    )
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return TemplateOut.model_validate(template)


@router.put("/{template_id}", response_model=TemplateOut)
async def update_template(
    template_id: str,
    data: TemplateUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Template).where(
            Template.template_id == template_id,
            Template.user_id == current_user.user_id,
        )
    )
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")

    if data.title is not None:
        template.title = data.title
    if data.category is not None:
        if data.category not in VALID_CATEGORIES:
            raise HTTPException(status_code=400, detail="Invalid category")
        template.category = data.category
    if data.content is not None:
        template.content = data.content
    if data.description is not None:
        template.description = data.description
    template.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(template)
    return TemplateOut.model_validate(template)


@router.delete("/{template_id}")
async def delete_template(
    template_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Template).where(
            Template.template_id == template_id,
            Template.user_id == current_user.user_id,
        )
    )
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    await db.delete(template)
    await db.commit()
    return {"message": "Template deleted"}
