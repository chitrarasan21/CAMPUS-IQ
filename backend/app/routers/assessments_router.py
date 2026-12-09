from typing import Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import MockAssessment, PracticeQuestion, StudentAttempt, StudyPlanItem, User

router = APIRouter(prefix="/api/assessments", tags=["assessments"])


@router.get("/questions")
def list_questions(
    track: str = Query(..., description="qpa | cat | mat | coe"),
    topic: Optional[str] = None,
    difficulty: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(PracticeQuestion).filter(PracticeQuestion.track == track)
    if topic and topic != "all":
        q = q.filter(PracticeQuestion.topic == topic)
    if difficulty and difficulty != "all":
        q = q.filter(PracticeQuestion.difficulty == difficulty)
    items = q.order_by(PracticeQuestion.id.asc()).all()
    return [
        {
            "id": item.id,
            "track": item.track,
            "topic": item.topic,
            "difficulty": item.difficulty,
            "question_type": item.question_type,
            "prompt": item.prompt,
            "options": item.options_json or [],
            "starter_code": item.starter_code or "",
            "is_demo": item.is_demo,
        }
        for item in items
    ]


class AttemptSubmit(BaseModel):
    question_id: int
    submitted_answer: str
    time_spent_sec: int = 30


@router.post("/attempt")
def submit_attempt(
    payload: AttemptSubmit,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    question = db.query(PracticeQuestion).filter(PracticeQuestion.id == payload.question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Practice question not found.")

    is_correct = payload.submitted_answer.strip() == question.correct_answer.strip()
    attempt = StudentAttempt(
        user_id=current_user.id,
        track=question.track,
        topic=question.topic,
        question_id=question.id,
        submitted_answer=payload.submitted_answer.strip(),
        is_correct=is_correct,
        score=100.0 if is_correct else 0.0,
        time_spent_sec=max(1, payload.time_spent_sec),
        is_simulated=question.is_demo,
    )
    db.add(attempt)
    db.commit()
    return {
        "is_correct": is_correct,
        "correct_answer": question.correct_answer,
        "explanation": question.explanation,
        "track": question.track,
        "topic": question.topic,
        "is_simulated": question.is_demo,
    }


class MockSubmitItem(BaseModel):
    question_id: int
    submitted_answer: str


class MockSubmitRequest(BaseModel):
    track: str
    title: str
    answers: List[MockSubmitItem]


@router.post("/mock")
def submit_mock_assessment(
    payload: MockSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not payload.answers:
        raise HTTPException(status_code=400, detail="Submit at least one answer.")
    q_ids = [a.question_id for a in payload.answers]
    questions = db.query(PracticeQuestion).filter(PracticeQuestion.id.in_(q_ids)).all()
    q_map = {q.id: q for q in questions}

    correct_count = 0
    topic_stats: Dict[str, Dict[str, int]] = {}
    detailed_review = []

    for ans in payload.answers:
        q = q_map.get(ans.question_id)
        if not q:
            continue
        is_ok = ans.submitted_answer.strip() == q.correct_answer.strip()
        if is_ok:
            correct_count += 1
        ts = topic_stats.setdefault(q.topic, {"total": 0, "correct": 0})
        ts["total"] += 1
        if is_ok:
            ts["correct"] += 1

        db.add(
            StudentAttempt(
                user_id=current_user.id,
                track=q.track,
                topic=q.topic,
                question_id=q.id,
                submitted_answer=ans.submitted_answer.strip(),
                is_correct=is_ok,
                score=100.0 if is_ok else 0.0,
                time_spent_sec=45,
                is_simulated=True,
            )
        )
        detailed_review.append(
            {
                "question_id": q.id,
                "topic": q.topic,
                "prompt": q.prompt,
                "submitted_answer": ans.submitted_answer,
                "correct_answer": q.correct_answer,
                "is_correct": is_ok,
                "explanation": q.explanation,
            }
        )

    total = max(len(detailed_review), 1)
    score_percent = round((correct_count / total) * 100, 1)
    breakdown = {
        topic: round((vals["correct"] / vals["total"]) * 100, 1)
        for topic, vals in topic_stats.items()
    }

    mock = MockAssessment(
        user_id=current_user.id,
        track=payload.track,
        title=payload.title,
        total_questions=total,
        correct_count=correct_count,
        score_percent=score_percent,
        topic_breakdown_json=breakdown,
        is_simulated=True,
    )
    db.add(mock)
    db.commit()
    db.refresh(mock)

    return {
        "id": mock.id,
        "track": mock.track,
        "title": mock.title,
        "total_questions": total,
        "correct_count": correct_count,
        "score_percent": score_percent,
        "topic_breakdown": breakdown,
        "is_simulated": True,
        "review": detailed_review,
    }


@router.get("/mock/history")
def mock_history(
    track: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(MockAssessment).filter(MockAssessment.user_id == current_user.id)
    if track:
        q = q.filter(MockAssessment.track == track)
    rows = q.order_by(MockAssessment.created_at.desc()).limit(20).all()
    return [
        {
            "id": r.id,
            "track": r.track,
            "title": r.title,
            "total_questions": r.total_questions,
            "correct_count": r.correct_count,
            "score_percent": r.score_percent,
            "topic_breakdown": r.topic_breakdown_json or {},
            "is_simulated": r.is_simulated,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]


@router.get("/study-plan")
def list_study_plan(
    track: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(StudyPlanItem).filter(StudyPlanItem.user_id == current_user.id)
    if track:
        q = q.filter(StudyPlanItem.track == track)
    rows = q.order_by(StudyPlanItem.scheduled_date.asc(), StudyPlanItem.id.desc()).all()
    return [
        {
            "id": r.id,
            "track": r.track,
            "title": r.title,
            "topic": r.topic,
            "scheduled_date": r.scheduled_date,
            "duration_mins": r.duration_mins,
            "status": r.status,
            "ai_generated": r.ai_generated,
            "notes": r.notes,
        }
        for r in rows
    ]


class StudyPlanCreate(BaseModel):
    track: str
    title: str
    topic: str = "General"
    scheduled_date: str
    duration_mins: int = 45
    notes: str = ""


@router.post("/study-plan")
def create_study_item(
    payload: StudyPlanCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = StudyPlanItem(
        user_id=current_user.id,
        track=payload.track,
        title=payload.title.strip(),
        topic=payload.topic.strip(),
        scheduled_date=payload.scheduled_date,
        duration_mins=max(10, payload.duration_mins),
        status="pending",
        ai_generated=False,
        notes=payload.notes.strip(),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return {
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


class StudyPlanPatch(BaseModel):
    status: str


@router.patch("/study-plan/{item_id}")
def update_study_item(
    item_id: int,
    payload: StudyPlanPatch,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(StudyPlanItem)
        .filter(StudyPlanItem.id == item_id, StudyPlanItem.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Study item not found.")
    if payload.status not in {"pending", "in_progress", "completed"}:
        raise HTTPException(status_code=400, detail="Invalid status.")
    item.status = payload.status
    db.commit()
    return {"id": item.id, "status": item.status}


@router.delete("/study-plan/{item_id}")
def delete_study_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(StudyPlanItem)
        .filter(StudyPlanItem.id == item_id, StudyPlanItem.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Study item not found.")
    db.delete(item)
    db.commit()
    return {"deleted": True}
