from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..ai_service import compute_student_analytics
from ..auth import get_current_user
from ..database import get_db
from ..models import (
    Announcement,
    InstitutionalConfig,
    KnowledgeDocument,
    RewardActivityLog,
    User,
)

router = APIRouter(prefix="/api/modules", tags=["modules"])


@router.get("/{module_key}")
def get_module_overview(
    module_key: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    allowed = {"qpa", "growth_card", "coe_growth", "hackathon", "coins", "cat", "mat"}
    if module_key not in allowed:
        raise HTTPException(status_code=404, detail="Unknown module key.")

    configs = (
        db.query(InstitutionalConfig)
        .filter(InstitutionalConfig.module_key == module_key)
        .order_by(InstitutionalConfig.id.asc())
        .all()
    )
    docs = (
        db.query(KnowledgeDocument)
        .filter(
            KnowledgeDocument.module_tag == module_key,
            KnowledgeDocument.status == "verified",
        )
        .order_by(KnowledgeDocument.created_at.desc())
        .all()
    )
    announcements = (
        db.query(Announcement)
        .filter(Announcement.target_module.in_(["all", module_key]))
        .order_by(Announcement.created_at.desc())
        .limit(5)
        .all()
    )
    analytics = compute_student_analytics(db, current_user)

    extra = {}
    if module_key == "coins":
        logs = (
            db.query(RewardActivityLog)
            .filter(RewardActivityLog.user_id == current_user.id)
            .order_by(RewardActivityLog.created_at.desc())
            .all()
        )
        extra["reward_logs"] = [
            {
                "id": l.id,
                "activity_name": l.activity_name,
                "category": l.category,
                "status": l.status,
                "coins_note": l.coins_note,
                "is_simulated": l.is_simulated,
                "verified_rule_ref": l.verified_rule_ref,
                "created_at": l.created_at.isoformat(),
            }
            for l in logs
        ]

    return {
        "module_key": module_key,
        "configs": [
            {
                "id": c.id,
                "item_key": c.item_key,
                "title": c.title,
                "verification_status": c.verification_status,
                "official_definition": c.official_definition,
                "metadata": c.metadata_json or {},
                "updated_at": c.updated_at.isoformat() if c.updated_at else None,
            }
            for c in configs
        ],
        "verified_documents": [
            {
                "id": d.id,
                "title": d.title,
                "source_label": d.source_label,
                "is_demo": d.is_demo,
                "excerpt": d.content[:400],
            }
            for d in docs
        ],
        "announcements": [
            {
                "id": a.id,
                "title": a.title,
                "body": a.body,
                "priority": a.priority,
                "created_at": a.created_at.isoformat(),
            }
            for a in announcements
        ],
        "analytics": analytics,
        "extra": extra,
    }


class RewardLogCreate(BaseModel):
    activity_name: str
    category: str = "academic"


@router.post("/coins/log")
def log_legitimate_activity(
    payload: RewardLogCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    coin_cfg = (
        db.query(InstitutionalConfig)
        .filter(InstitutionalConfig.module_key == "coins", InstitutionalConfig.item_key == "coin_system_rules")
        .first()
    )
    verified = coin_cfg is not None and coin_cfg.verification_status == "verified"
    entry = RewardActivityLog(
        user_id=current_user.id,
        activity_name=payload.activity_name.strip(),
        category=payload.category,
        status="logged_pending_audit" if verified else "simulated_demo",
        coins_note=(
            "Logged against verified institutional rules"
            if verified
            else "Simulated tracking only — official coin value pending institutional verification"
        ),
        is_simulated=not verified,
        verified_rule_ref=coin_cfg.title if verified else "Pending Admin Verification",
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return {
        "id": entry.id,
        "activity_name": entry.activity_name,
        "category": entry.category,
        "status": entry.status,
        "coins_note": entry.coins_note,
        "is_simulated": entry.is_simulated,
        "created_at": entry.created_at.isoformat(),
    }
