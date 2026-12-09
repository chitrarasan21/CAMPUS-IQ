from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..auth import require_admin
from ..database import get_db
from ..models import (
    Announcement,
    HackathonEvent,
    InstitutionalConfig,
    KnowledgeDocument,
    LearningResource,
    PracticeQuestion,
    User,
)
from ..rag import extract_text_from_bytes, index_document

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/overview")
def admin_overview(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    docs = db.query(KnowledgeDocument).order_by(KnowledgeDocument.created_at.desc()).all()
    configs = db.query(InstitutionalConfig).order_by(InstitutionalConfig.module_key.asc(), InstitutionalConfig.id.asc()).all()
    questions = db.query(PracticeQuestion).order_by(PracticeQuestion.track.asc(), PracticeQuestion.id.desc()).all()
    resources = db.query(LearningResource).order_by(LearningResource.id.desc()).all()
    hackathons = db.query(HackathonEvent).order_by(HackathonEvent.id.desc()).all()
    announcements = db.query(Announcement).order_by(Announcement.created_at.desc()).all()

    return {
        "documents": [
            {
                "id": d.id,
                "title": d.title,
                "module_tag": d.module_tag,
                "category": d.category,
                "source_label": d.source_label,
                "status": d.status,
                "is_demo": d.is_demo,
                "content_preview": d.content[:300],
                "created_at": d.created_at.isoformat(),
            }
            for d in docs
        ],
        "configs": [
            {
                "id": c.id,
                "module_key": c.module_key,
                "item_key": c.item_key,
                "title": c.title,
                "verification_status": c.verification_status,
                "official_definition": c.official_definition,
                "metadata": c.metadata_json or {},
                "updated_at": c.updated_at.isoformat() if c.updated_at else None,
            }
            for c in configs
        ],
        "questions": [
            {
                "id": q.id,
                "track": q.track,
                "topic": q.topic,
                "difficulty": q.difficulty,
                "question_type": q.question_type,
                "prompt": q.prompt,
                "options": q.options_json or [],
                "correct_answer": q.correct_answer,
                "is_demo": q.is_demo,
            }
            for q in questions
        ],
        "resources": [
            {
                "id": r.id,
                "title": r.title,
                "resource_type": r.resource_type,
                "topic": r.topic,
                "skill_category": r.skill_category,
                "difficulty": r.difficulty,
                "url": r.url,
            }
            for r in resources
        ],
        "hackathons": [
            {
                "id": h.id,
                "title": h.title,
                "organizer": h.organizer,
                "mode": h.mode,
                "deadline": h.deadline,
                "theme": h.theme,
                "is_demo": h.is_demo,
            }
            for h in hackathons
        ],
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


class DocumentCreate(BaseModel):
    title: str
    module_tag: str = "general"
    category: str = "official_policy"
    source_label: str = "Official Institutional Document"
    content: str
    status: str = "verified"
    is_demo: bool = False


@router.post("/documents")
async def create_document(
    payload: DocumentCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    doc = KnowledgeDocument(
        title=payload.title.strip(),
        module_tag=payload.module_tag,
        category=payload.category,
        source_label=payload.source_label.strip(),
        content=payload.content.strip(),
        status=payload.status,
        is_demo=payload.is_demo,
        uploaded_by=admin.id,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    chunks_count = await index_document(db, doc)
    return {"id": doc.id, "title": doc.title, "status": doc.status, "chunks_indexed": chunks_count}


@router.post("/documents/upload")
async def upload_document_file(
    title: str = Form(...),
    module_tag: str = Form("general"),
    source_label: str = Form("Official College Upload"),
    status: str = Form("pending"),
    file: UploadFile = File(...),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    raw = await file.read()
    extracted = extract_text_from_bytes(file.filename or "upload.txt", raw)
    if not extracted:
        raise HTTPException(status_code=400, detail="Could not extract readable text from uploaded file.")
    doc = KnowledgeDocument(
        title=title.strip(),
        module_tag=module_tag,
        category="uploaded_file",
        source_label=source_label.strip(),
        content=extracted,
        status=status,
        is_demo=False,
        uploaded_by=admin.id,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    chunks_count = await index_document(db, doc)
    return {"id": doc.id, "title": doc.title, "status": doc.status, "chunks_indexed": chunks_count}


class DocumentStatusPatch(BaseModel):
    status: str
    is_demo: Optional[bool] = None


@router.patch("/documents/{doc_id}")
def update_document_status(
    doc_id: int,
    payload: DocumentStatusPatch,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    doc = db.query(KnowledgeDocument).filter(KnowledgeDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    if payload.status not in {"pending", "verified", "archived"}:
        raise HTTPException(status_code=400, detail="Invalid status.")
    doc.status = payload.status
    if payload.is_demo is not None:
        doc.is_demo = payload.is_demo
    db.commit()
    return {"id": doc.id, "status": doc.status, "is_demo": doc.is_demo}


@router.delete("/documents/{doc_id}")
def delete_document(
    doc_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    doc = db.query(KnowledgeDocument).filter(KnowledgeDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    db.delete(doc)
    db.commit()
    return {"deleted": True}


class ConfigUpdate(BaseModel):
    title: Optional[str] = None
    verification_status: str
    official_definition: str
    metadata: Optional[Dict[str, Any]] = None


@router.put("/configs/{config_id}")
def update_institutional_config(
    config_id: int,
    payload: ConfigUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    cfg = db.query(InstitutionalConfig).filter(InstitutionalConfig.id == config_id).first()
    if not cfg:
        raise HTTPException(status_code=404, detail="Config item not found.")
    if payload.verification_status not in {"verified", "needs_verification"}:
        raise HTTPException(status_code=400, detail="Invalid verification_status.")
    if payload.title:
        cfg.title = payload.title.strip()
    cfg.verification_status = payload.verification_status
    cfg.official_definition = payload.official_definition.strip()
    if payload.metadata is not None:
        cfg.metadata_json = payload.metadata
    cfg.updated_by = admin.id
    db.commit()
    db.refresh(cfg)
    return {
        "id": cfg.id,
        "module_key": cfg.module_key,
        "item_key": cfg.item_key,
        "title": cfg.title,
        "verification_status": cfg.verification_status,
        "official_definition": cfg.official_definition,
        "metadata": cfg.metadata_json or {},
    }


class QuestionCreate(BaseModel):
    track: str
    topic: str
    difficulty: str = "beginner"
    question_type: str = "mcq"
    prompt: str
    options: List[str]
    correct_answer: str
    explanation: str = ""
    starter_code: str = ""
    is_demo: bool = False


@router.post("/questions")
def add_question(
    payload: QuestionCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if payload.track not in {"qpa", "cat", "mat", "coe"}:
        raise HTTPException(status_code=400, detail="Invalid track.")
    q = PracticeQuestion(
        track=payload.track,
        topic=payload.topic.strip(),
        difficulty=payload.difficulty,
        question_type=payload.question_type,
        prompt=payload.prompt.strip(),
        options_json=payload.options,
        correct_answer=payload.correct_answer.strip(),
        explanation=payload.explanation.strip(),
        starter_code=payload.starter_code,
        is_demo=payload.is_demo,
        created_by=admin.id,
    )
    db.add(q)
    db.commit()
    db.refresh(q)
    return {"id": q.id, "track": q.track, "topic": q.topic}


@router.delete("/questions/{q_id}")
def remove_question(q_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    q = db.query(PracticeQuestion).filter(PracticeQuestion.id == q_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found.")
    db.delete(q)
    db.commit()
    return {"deleted": True}


class ResourceCreate(BaseModel):
    title: str
    resource_type: str
    topic: str
    skill_category: str
    difficulty: str = "beginner"
    url: str
    description: str
    estimated_mins: int = 30


@router.post("/resources")
def add_resource(
    payload: ResourceCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    r = LearningResource(
        title=payload.title.strip(),
        resource_type=payload.resource_type,
        topic=payload.topic.strip(),
        skill_category=payload.skill_category.strip(),
        difficulty=payload.difficulty,
        url=payload.url.strip(),
        description=payload.description.strip(),
        estimated_mins=payload.estimated_mins,
        is_demo=False,
        created_by=admin.id,
    )
    db.add(r)
    db.commit()
    db.refresh(r)
    return {"id": r.id, "title": r.title}


@router.delete("/resources/{r_id}")
def remove_resource(r_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    r = db.query(LearningResource).filter(LearningResource.id == r_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Resource not found.")
    db.delete(r)
    db.commit()
    return {"deleted": True}


class HackathonCreate(BaseModel):
    title: str
    organizer: str
    mode: str = "hybrid"
    deadline: str
    theme: str
    description: str
    registration_url: str = ""
    beginner_friendly: bool = True
    is_demo: bool = False


@router.post("/hackathons")
def add_hackathon(
    payload: HackathonCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    h = HackathonEvent(
        title=payload.title.strip(),
        organizer=payload.organizer.strip(),
        mode=payload.mode,
        deadline=payload.deadline.strip(),
        theme=payload.theme.strip(),
        description=payload.description.strip(),
        registration_url=payload.registration_url.strip(),
        beginner_friendly=payload.beginner_friendly,
        is_demo=payload.is_demo,
        created_by=admin.id,
    )
    db.add(h)
    db.commit()
    db.refresh(h)
    return {"id": h.id, "title": h.title}


@router.delete("/hackathons/{h_id}")
def remove_hackathon(h_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    h = db.query(HackathonEvent).filter(HackathonEvent.id == h_id).first()
    if not h:
        raise HTTPException(status_code=404, detail="Hackathon not found.")
    db.delete(h)
    db.commit()
    return {"deleted": True}


class AnnouncementCreate(BaseModel):
    title: str
    body: str
    target_module: str = "all"
    priority: str = "normal"


@router.post("/announcements")
def add_announcement(
    payload: AnnouncementCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    a = Announcement(
        title=payload.title.strip(),
        body=payload.body.strip(),
        target_module=payload.target_module,
        priority=payload.priority,
        created_by=admin.id,
    )
    db.add(a)
    db.commit()
    db.refresh(a)
    return {"id": a.id, "title": a.title}


@router.delete("/announcements/{a_id}")
def remove_announcement(a_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    a = db.query(Announcement).filter(Announcement.id == a_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Announcement not found.")
    db.delete(a)
    db.commit()
    return {"deleted": True}
