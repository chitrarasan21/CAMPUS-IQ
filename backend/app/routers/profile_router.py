from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..ai_service import compute_student_analytics, generate_daily_recommendations
from ..auth import get_current_user
from ..database import get_db
from ..models import (
    Announcement,
    HackathonEvent,
    InstitutionalConfig,
    KnowledgeDocument,
    LearningResource,
    MockAssessment,
    RewardActivityLog,
    StudyPlanItem,
    User,
    VideoLesson,
)
from .auth_router import _serialize_user

router = APIRouter(prefix="/api", tags=["profile_dashboard"])


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    department: Optional[str] = None
    academic_year: Optional[str] = None
    current_semester: Optional[str] = None
    skill_level: Optional[str] = None
    learning_interests: Optional[List[str]] = None
    career_interests: Optional[List[str]] = None
    learning_goals: Optional[str] = None
    data_consent: Optional[bool] = None
    demo_mode: Optional[bool] = None


@router.get("/profile")
def get_profile(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)


@router.put("/profile")
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.data_consent is False:
        raise HTTPException(
            status_code=400,
            detail="CampusIQ requires consent to process your personalization profile.",
        )
    for field in [
        "full_name",
        "department",
        "academic_year",
        "current_semester",
        "skill_level",
        "learning_interests",
        "career_interests",
        "learning_goals",
        "data_consent",
        "demo_mode",
    ]:
        val = getattr(payload, field)
        if val is not None:
            setattr(current_user, field, val)
    db.commit()
    db.refresh(current_user)
    return _serialize_user(current_user)


@router.get("/dashboard")
async def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    analytics = compute_student_analytics(db, current_user)
    daily_ai = await generate_daily_recommendations(db, current_user, analytics=analytics)

    upcoming_study = (
        db.query(StudyPlanItem)
        .filter(StudyPlanItem.user_id == current_user.id, StudyPlanItem.status != "completed")
        .order_by(StudyPlanItem.scheduled_date.asc())
        .limit(5)
        .all()
    )
    upcoming_hackathons = (
        db.query(HackathonEvent).order_by(HackathonEvent.deadline.asc()).limit(3).all()
    )
    announcements = (
        db.query(Announcement).order_by(Announcement.created_at.desc()).limit(4).all()
    )
    recent_mocks = (
        db.query(MockAssessment)
        .filter(MockAssessment.user_id == current_user.id)
        .order_by(MockAssessment.created_at.desc())
        .limit(4)
        .all()
    )

    # Check whether official coin rules are verified
    coin_cfg = (
        db.query(InstitutionalConfig)
        .filter(InstitutionalConfig.module_key == "coins", InstitutionalConfig.item_key == "coin_system_rules")
        .first()
    )
    coins_verified = coin_cfg is not None and coin_cfg.verification_status == "verified"
    reward_logs = (
        db.query(RewardActivityLog)
        .filter(RewardActivityLog.user_id == current_user.id)
        .order_by(RewardActivityLog.created_at.desc())
        .limit(5)
        .all()
    )

    # QPA preparation progress
    qpa_stats = analytics["by_track"].get("qpa", {"total": 0, "correct": 0, "accuracy": 0.0})
    qpa_progress = min(100, int((qpa_stats["total"] * 12) + (qpa_stats["accuracy"] * 0.4)))

    # Growth readiness indicator (explicitly non-institutional readiness index until SPR/CRR/CRS verified)
    growth_configs = (
        db.query(InstitutionalConfig)
        .filter(InstitutionalConfig.module_key == "growth_card")
        .all()
    )
    verified_growth_metrics = sum(1 for c in growth_configs if c.verification_status == "verified")

    recommended_resources = db.query(LearningResource).limit(4).all()

    return {
        "user": _serialize_user(current_user),
        "analytics": analytics,
        "qpa_progress": {
            "percent": qpa_progress,
            "attempts": qpa_stats["total"],
            "accuracy": qpa_stats["accuracy"],
            "is_simulated": True,
        },
        "growth_overview": {
            "practice_readiness_index": round(
                (analytics["overall_accuracy"] * 0.5) + (analytics["study_completion_percent"] * 0.5), 1
            ),
            "verified_institutional_metrics": verified_growth_metrics,
            "total_institutional_metrics": len(growth_configs),
            "note": "Official SPR/CRR/CRS scores require verified institutional formulas.",
        },
        "coin_status": {
            "verified": coins_verified,
            "balance_display": "Pending Official Policy" if not coins_verified else "Verified Ledger Active",
            "recent_logs": [
                {
                    "id": r.id,
                    "activity_name": r.activity_name,
                    "status": r.status,
                    "coins_note": r.coins_note,
                    "is_simulated": r.is_simulated,
                }
                for r in reward_logs
            ],
        },
        "upcoming_activities": [
            {
                "id": s.id,
                "type": "study_task",
                "track": s.track,
                "title": s.title,
                "date": s.scheduled_date,
                "duration_mins": s.duration_mins,
                "status": s.status,
            }
            for s in upcoming_study
        ]
        + [
            {
                "id": h.id,
                "type": "hackathon",
                "track": "hackathon",
                "title": h.title,
                "date": h.deadline,
                "duration_mins": 0,
                "status": h.mode,
            }
            for h in upcoming_hackathons
        ],
        "recent_achievements": [
            {
                "title": m.title,
                "score_percent": m.score_percent,
                "track": m.track,
                "is_simulated": m.is_simulated,
                "date": m.created_at.isoformat(),
            }
            for m in recent_mocks
        ],
        "recommended_resources": [
            {
                "id": r.id,
                "title": r.title,
                "resource_type": r.resource_type,
                "topic": r.topic,
                "difficulty": r.difficulty,
                "estimated_mins": r.estimated_mins,
                "url": r.url,
            }
            for r in recommended_resources
        ],
        "ai_daily_recommendations": daily_ai["recommendations"],
        "ai_insight_summary": daily_ai["insight_summary"],
        "ai_mode": daily_ai["ai_mode"],
        "announcements": [
            {
                "id": a.id,
                "title": a.title,
                "body": a.body,
                "target_module": a.target_module,
                "priority": a.priority,
                "created_at": a.created_at.isoformat(),
            }
            for a in announcements
        ],
    }


@router.get("/search")
def global_search(
    q: str = Query(..., min_length=1),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    term = f"%{q.strip()}%"
    docs = (
        db.query(KnowledgeDocument)
        .filter(
            KnowledgeDocument.status == "verified",
            (KnowledgeDocument.title.ilike(term) | KnowledgeDocument.content.ilike(term)),
        )
        .limit(6)
        .all()
    )
    resources = (
        db.query(LearningResource)
        .filter(
            LearningResource.title.ilike(term)
            | LearningResource.topic.ilike(term)
            | LearningResource.description.ilike(term)
        )
        .limit(6)
        .all()
    )
    hackathons = (
        db.query(HackathonEvent)
        .filter(HackathonEvent.title.ilike(term) | HackathonEvent.theme.ilike(term))
        .limit(4)
        .all()
    )
    videos = (
        db.query(VideoLesson)
        .filter(
            VideoLesson.title.ilike(term)
            | VideoLesson.category.ilike(term)
            | VideoLesson.description.ilike(term)
        )
        .limit(6)
        .all()
    )

    modules = [
        {"key": "qpa", "title": "My QPA", "desc": "QPA preparation, portal concepts, coding & mock tests"},
        {"key": "growth_card", "title": "Growth Card", "desc": "Career readiness, SPR/CRR/CRS status & skill passport"},
        {"key": "coe_growth", "title": "COE Growth", "desc": "Center of Excellence tracks & configurable preparation"},
        {"key": "hackathon", "title": "Hackathon Hub", "desc": "Hackathon guide, AI idea generator, team & pitch prep"},
        {"key": "coins", "title": "Coins & Rewards", "desc": "Verified coin policy, integrity guide & reward log"},
        {"key": "mentor", "title": "AI Personal Mentor", "desc": "RAG-grounded academic & career assistant"},
        {"key": "cat", "title": "CAT Track", "desc": "Institution-specific CAT preparation track"},
        {"key": "mat", "title": "MAT Track", "desc": "Independent institution-specific MAT preparation track"},
        {"key": "resources", "title": "Learning Resources", "desc": "Tutorials, videos, docs, coding & interview prep"},
    ]
    q_low = q.strip().lower()
    matched_modules = [m for m in modules if q_low in m["title"].lower() or q_low in m["desc"].lower()]

    return {
        "modules": matched_modules,
        "documents": [
            {
                "id": d.id,
                "title": d.title,
                "module_tag": d.module_tag,
                "source_label": d.source_label,
                "is_demo": d.is_demo,
            }
            for d in docs
        ],
        "resources": [
            {
                "id": r.id,
                "title": r.title,
                "resource_type": r.resource_type,
                "topic": r.topic,
                "difficulty": r.difficulty,
                "url": r.url,
            }
            for r in resources
        ],
        "hackathons": [
            {"id": h.id, "title": h.title, "theme": h.theme, "deadline": h.deadline}
            for h in hackathons
        ],
        "videos": [
            {
                "id": v.id,
                "module_id": v.module_id,
                "title": v.title,
                "category": v.category,
                "difficulty": v.difficulty,
                "lesson_type": v.lesson_type,
            }
            for v in videos
        ],
    }
