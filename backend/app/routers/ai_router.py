from datetime import date, timedelta
from typing import Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..ai_service import (
    answer_student_question,
    compute_student_analytics,
    generate_daily_recommendations,
    generate_hackathon_ideas,
    generate_learning_plan,
    get_ai_status,
    solve_doubt,
    summarize_document_text,
)
from ..auth import get_current_user
from ..database import get_db
from ..models import ChatMessage, StudyPlanItem, User

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.get("/status")
def ai_status(current_user: User = Depends(get_current_user)):
    return get_ai_status()


@router.get("/chat/history")
def chat_history(
    context_module: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(ChatMessage).filter(ChatMessage.user_id == current_user.id)
    if context_module:
        q = q.filter(ChatMessage.context_module == context_module)
    rows = q.order_by(ChatMessage.created_at.asc()).limit(60).all()
    return [
        {
            "id": m.id,
            "context_module": m.context_module,
            "role": m.role,
            "content": m.content,
            "citations": m.citations_json or [],
            "ai_mode": m.ai_mode,
            "created_at": m.created_at.isoformat(),
        }
        for m in rows
    ]


class ChatAskRequest(BaseModel):
    message: str
    context_module: str = "general"


@router.post("/chat")
async def ask_mentor(
    payload: ChatAskRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_msg = ChatMessage(
        user_id=current_user.id,
        context_module=payload.context_module,
        role="user",
        content=payload.message.strip(),
        citations_json=[],
        ai_mode="user",
    )
    db.add(user_msg)
    db.commit()

    result = await answer_student_question(
        db, current_user, payload.message.strip(), context_module=payload.context_module
    )

    bot_msg = ChatMessage(
        user_id=current_user.id,
        context_module=payload.context_module,
        role="assistant",
        content=result["answer"],
        citations_json=result["citations"],
        ai_mode=result["ai_mode"],
    )
    db.add(bot_msg)
    db.commit()
    db.refresh(bot_msg)

    return {
        "id": bot_msg.id,
        "role": "assistant",
        "content": bot_msg.content,
        "citations": result["citations"],
        "unverified_topics": result["unverified_topics"],
        "ai_mode": result["ai_mode"],
        "created_at": bot_msg.created_at.isoformat(),
    }


@router.delete("/chat/history")
def clear_chat_history(
    context_module: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(ChatMessage).filter(ChatMessage.user_id == current_user.id)
    if context_module:
        q = q.filter(ChatMessage.context_module == context_module)
    q.delete()
    db.commit()
    return {"cleared": True}


class LearningPlanRequest(BaseModel):
    track: str = "general"
    hours_per_week: int = 8


@router.post("/learning-plan")
async def create_learning_plan(
    payload: LearningPlanRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return await generate_learning_plan(
        db, current_user, track=payload.track, hours_per_week=payload.hours_per_week
    )


class StudyPlanGenerateRequest(BaseModel):
    track: str = "cat"
    days: int = 4


@router.post("/study-plan-generate")
async def generate_and_save_study_plan(
    payload: StudyPlanGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    analytics = compute_student_analytics(db, current_user)
    weak_for_track = [w["topic"] for w in analytics["weak_topics"] if w["track"] == payload.track]
    default_topics = {
        "qpa": ["Data Structures & Hashing", "Algorithms & Complexity", "SQL & Databases", "Coding Dry-Runs"],
        "cat": ["Analytical Logic (Demo)", "Quantitative Foundations (Demo)", "Data Interpretation (Demo)", "Structured Problem Solving (Demo)"],
        "mat": ["Applied Computing Logic (Demo)", "Systems & Debugging (Demo)", "Technical Comprehension (Demo)", "Quantitative Modeling (Demo)"],
        "coe": ["Applied Engineering Mastery (Demo)", "Architecture & Documentation", "Peer Review Readiness", "Prototype Verification"],
    }
    topics = weak_for_track + [t for t in default_topics.get(payload.track, ["Core Foundations"]) if t not in weak_for_track]
    today = date.today()
    created = []
    for idx in range(min(max(payload.days, 1), 7)):
        topic = topics[idx % len(topics)]
        item = StudyPlanItem(
            user_id=current_user.id,
            track=payload.track,
            title=f"AI Sprint Day {idx + 1}: {topic}",
            topic=topic,
            scheduled_date=(today + timedelta(days=idx)).isoformat(),
            duration_mins=45,
            status="pending",
            ai_generated=True,
            notes="Auto-scheduled prioritizing weak areas & unpracticed topics.",
        )
        db.add(item)
        db.commit()
        db.refresh(item)
        created.append(
            {
                "id": item.id,
                "track": item.track,
                "title": item.title,
                "topic": item.topic,
                "scheduled_date": item.scheduled_date,
                "duration_mins": item.duration_mins,
                "status": item.status,
                "ai_generated": item.ai_generated,
                "notes": item.notes,
            }
        )
    return {"created": created, "ai_mode": get_ai_status()["mode_label"]}


class HackathonIdeasRequest(BaseModel):
    theme: str = "AI for Campus & Student Success"
    team_size: int = 3
    skill_focus: str = "Full-Stack + AI"


@router.post("/hackathon-ideas")
async def hackathon_ideas(
    payload: HackathonIdeasRequest,
    current_user: User = Depends(get_current_user),
):
    return await generate_hackathon_ideas(
        current_user,
        theme=payload.theme,
        team_size=payload.team_size,
        skill_focus=payload.skill_focus,
    )


class DoubtRequest(BaseModel):
    doubt: str
    topic: str = "General"


@router.post("/doubt-solver")
async def doubt_solver(
    payload: DoubtRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return await solve_doubt(db, payload.doubt, topic=payload.topic)


class SummarizeRequest(BaseModel):
    title: str = "Study Document"
    content: str


@router.post("/summarize")
async def summarize_doc(
    payload: SummarizeRequest,
    current_user: User = Depends(get_current_user),
):
    return await summarize_document_text(payload.title, payload.content)


@router.get("/performance-analysis")
@router.get("/weakness-detection")
@router.get("/progress-insights")
async def performance_and_insights(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return await generate_daily_recommendations(db, current_user)


@router.get("/recommendations")
async def recommendations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return await generate_daily_recommendations(db, current_user)
