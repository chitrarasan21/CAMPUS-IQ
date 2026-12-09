from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import LearningResource, User

router = APIRouter(prefix="/api/resources", tags=["resources"])


@router.get("")
def list_resources(
    resource_type: Optional[str] = None,
    difficulty: Optional[str] = None,
    skill_category: Optional[str] = None,
    topic: Optional[str] = None,
    q: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(LearningResource)
    if resource_type and resource_type != "all":
        query = query.filter(LearningResource.resource_type == resource_type)
    if difficulty and difficulty != "all":
        query = query.filter(LearningResource.difficulty == difficulty)
    if skill_category and skill_category != "all":
        query = query.filter(LearningResource.skill_category == skill_category)
    if topic and topic != "all":
        query = query.filter(LearningResource.topic == topic)
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(
            LearningResource.title.ilike(term)
            | LearningResource.description.ilike(term)
            | LearningResource.topic.ilike(term)
        )
    rows = query.order_by(LearningResource.id.asc()).all()
    return [
        {
            "id": r.id,
            "title": r.title,
            "resource_type": r.resource_type,
            "topic": r.topic,
            "skill_category": r.skill_category,
            "difficulty": r.difficulty,
            "url": r.url,
            "description": r.description,
            "estimated_mins": r.estimated_mins,
            "is_demo": r.is_demo,
        }
        for r in rows
    ]
