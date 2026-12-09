from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..auth import create_access_token, get_current_user, hash_password, verify_password
from ..config import ALLOW_DEMO_LOGIN
from ..database import get_db
from ..models import User

router = APIRouter(prefix="/api/auth", tags=["auth"])


class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=4, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=255)
    department: str = "Computer Science & Engineering"
    academic_year: str = "1st Year"
    current_semester: str = "Semester 1"
    skill_level: str = "Beginner"
    learning_interests: List[str] = []
    career_interests: List[str] = []
    learning_goals: str = ""
    data_consent: bool = True


class LoginRequest(BaseModel):
    email: str
    password: str


def _serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "role": user.role,
        "full_name": user.full_name,
        "department": user.department,
        "academic_year": user.academic_year,
        "current_semester": user.current_semester,
        "skill_level": user.skill_level,
        "learning_interests": user.learning_interests or [],
        "career_interests": user.career_interests or [],
        "learning_goals": user.learning_goals or "",
        "data_consent": bool(user.data_consent),
        "demo_mode": bool(user.demo_mode),
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if not payload.data_consent:
        raise HTTPException(
            status_code=400,
            detail="Consent is required before storing and personalizing student learning data.",
        )
    email_norm = payload.email.strip().lower()
    if "@" not in email_norm:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if db.query(User).filter(User.email == email_norm).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    # Self-registration always creates a student account (admin accounts are provisioned securely)
    user = User(
        email=email_norm,
        password_hash=hash_password(payload.password),
        role="student",
        full_name=payload.full_name.strip(),
        department=payload.department.strip(),
        academic_year=payload.academic_year.strip(),
        current_semester=payload.current_semester.strip(),
        skill_level=payload.skill_level.strip(),
        learning_interests=payload.learning_interests,
        career_interests=payload.career_interests,
        learning_goals=payload.learning_goals.strip(),
        data_consent=payload.data_consent,
        demo_mode=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.role, user.email)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email_norm = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email_norm).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = create_access_token(user.id, user.role, user.email)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


class DemoLoginRequest(BaseModel):
    role: str = "student"


@router.post("/demo-login")
def demo_login(payload: DemoLoginRequest, db: Session = Depends(get_db)):
    if not ALLOW_DEMO_LOGIN:
        raise HTTPException(
            status_code=403,
            detail="Demo login is disabled in production.",
        )
    if payload.role not in {"student", "admin"}:
        raise HTTPException(status_code=400, detail="Invalid demo role.")
    target_email = "student@campusiq.edu" if payload.role == "student" else "admin@campusiq.edu"
    user = db.query(User).filter(User.email == target_email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Demo account not seeded.")
    token = create_access_token(user.id, user.role, user.email)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.get("/me")
def me(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)
