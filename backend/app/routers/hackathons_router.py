from typing import List
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import HackathonEvent, HackathonProjectPlan, User

router = APIRouter(prefix="/api/hackathons", tags=["hackathons"])


@router.get("/events")
def list_events(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.query(HackathonEvent).order_by(HackathonEvent.deadline.asc()).all()
    return [
        {
            "id": e.id,
            "title": e.title,
            "organizer": e.organizer,
            "mode": e.mode,
            "deadline": e.deadline,
            "theme": e.theme,
            "description": e.description,
            "registration_url": e.registration_url,
            "beginner_friendly": e.beginner_friendly,
            "is_demo": e.is_demo,
        }
        for e in rows
    ]


@router.get("/plans")
def list_project_plans(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(HackathonProjectPlan)
        .filter(HackathonProjectPlan.user_id == current_user.id)
        .order_by(HackathonProjectPlan.created_at.desc())
        .all()
    )
    return [
        {
            "id": p.id,
            "title": p.title,
            "problem_statement": p.problem_statement,
            "tech_stack": p.tech_stack_json or [],
            "milestones": p.milestones_json or [],
            "pitch_notes": p.pitch_notes,
            "ai_generated": p.ai_generated,
            "created_at": p.created_at.isoformat(),
        }
        for p in rows
    ]


class ProjectPlanCreate(BaseModel):
    title: str
    problem_statement: str
    tech_stack: List[str] = []
    milestones: List[str] = []
    pitch_notes: str = ""
    ai_generated: bool = False


@router.post("/plans")
def save_project_plan(
    payload: ProjectPlanCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = HackathonProjectPlan(
        user_id=current_user.id,
        title=payload.title.strip(),
        problem_statement=payload.problem_statement.strip(),
        tech_stack_json=payload.tech_stack,
        milestones_json=payload.milestones,
        pitch_notes=payload.pitch_notes.strip(),
        ai_generated=payload.ai_generated,
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return {
        "id": plan.id,
        "title": plan.title,
        "problem_statement": plan.problem_statement,
        "tech_stack": plan.tech_stack_json or [],
        "milestones": plan.milestones_json or [],
        "pitch_notes": plan.pitch_notes,
        "ai_generated": plan.ai_generated,
        "created_at": plan.created_at.isoformat(),
    }


@router.delete("/plans/{plan_id}")
def delete_project_plan(
    plan_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = (
        db.query(HackathonProjectPlan)
        .filter(HackathonProjectPlan.id == plan_id, HackathonProjectPlan.user_id == current_user.id)
        .first()
    )
    if not plan:
        raise HTTPException(status_code=404, detail="Project plan not found.")
    db.delete(plan)
    db.commit()
    return {"deleted": True}
