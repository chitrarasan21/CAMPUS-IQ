from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship
from .database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(32), default="student", nullable=False)  # student | admin
    full_name = Column(String(255), nullable=False)
    department = Column(String(128), default="Computer Science & Engineering")
    academic_year = Column(String(64), default="2nd Year")
    current_semester = Column(String(64), default="Semester 4")
    skill_level = Column(String(64), default="Intermediate")
    learning_interests = Column(JSON, default=list)
    career_interests = Column(JSON, default=list)
    learning_goals = Column(Text, default="")
    data_consent = Column(Boolean, default=True)
    demo_mode = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    attempts = relationship("StudentAttempt", back_populates="user", cascade="all, delete-orphan")
    mock_assessments = relationship("MockAssessment", back_populates="user", cascade="all, delete-orphan")
    study_items = relationship("StudyPlanItem", back_populates="user", cascade="all, delete-orphan")
    hackathon_plans = relationship("HackathonProjectPlan", back_populates="user", cascade="all, delete-orphan")
    chat_messages = relationship("ChatMessage", back_populates="user", cascade="all, delete-orphan")
    reward_logs = relationship("RewardActivityLog", back_populates="user", cascade="all, delete-orphan")
    video_progress = relationship("VideoProgress", back_populates="user", cascade="all, delete-orphan")


class KnowledgeDocument(Base):
    __tablename__ = "knowledge_documents"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    module_tag = Column(String(64), default="general", index=True)
    category = Column(String(64), default="guideline")
    source_label = Column(String(255), default="Institutional Upload")
    content = Column(Text, nullable=False)
    status = Column(String(32), default="pending", index=True)  # pending | verified | archived
    is_demo = Column(Boolean, default=False)
    uploaded_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    chunks = relationship("DocumentChunk", back_populates="document", cascade="all, delete-orphan")


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("knowledge_documents.id", ondelete="CASCADE"), index=True)
    chunk_index = Column(Integer, default=0)
    content = Column(Text, nullable=False)
    embedding_json = Column(JSON, nullable=True)
    tokens_json = Column(JSON, default=dict)

    document = relationship("KnowledgeDocument", back_populates="chunks")


class InstitutionalConfig(Base):
    __tablename__ = "institutional_configs"

    id = Column(Integer, primary_key=True, index=True)
    module_key = Column(String(64), index=True, nullable=False)  # qpa | growth_card | coe_growth | coins | cat | mat
    item_key = Column(String(128), index=True, nullable=False)
    title = Column(String(255), nullable=False)
    verification_status = Column(String(32), default="needs_verification")  # verified | needs_verification
    official_definition = Column(Text, default="")
    metadata_json = Column(JSON, default=dict)
    updated_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class PracticeQuestion(Base):
    __tablename__ = "practice_questions"

    id = Column(Integer, primary_key=True, index=True)
    track = Column(String(32), index=True, nullable=False)  # qpa | cat | mat | coe
    topic = Column(String(128), index=True, nullable=False)
    difficulty = Column(String(32), default="beginner")  # beginner | intermediate | advanced
    question_type = Column(String(32), default="mcq")  # mcq | coding
    prompt = Column(Text, nullable=False)
    options_json = Column(JSON, default=list)
    correct_answer = Column(Text, nullable=False)
    explanation = Column(Text, default="")
    starter_code = Column(Text, default="")
    is_demo = Column(Boolean, default=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class StudentAttempt(Base):
    __tablename__ = "student_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    track = Column(String(32), index=True, nullable=False)
    topic = Column(String(128), index=True, nullable=False)
    question_id = Column(Integer, ForeignKey("practice_questions.id", ondelete="CASCADE"), index=True)
    submitted_answer = Column(Text, default="")
    is_correct = Column(Boolean, default=False)
    score = Column(Float, default=0.0)
    time_spent_sec = Column(Integer, default=0)
    is_simulated = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="attempts")


class MockAssessment(Base):
    __tablename__ = "mock_assessments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    track = Column(String(32), index=True, nullable=False)  # qpa | cat | mat
    title = Column(String(255), nullable=False)
    total_questions = Column(Integer, default=0)
    correct_count = Column(Integer, default=0)
    score_percent = Column(Float, default=0.0)
    topic_breakdown_json = Column(JSON, default=dict)
    is_simulated = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="mock_assessments")


class StudyPlanItem(Base):
    __tablename__ = "study_plan_items"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    track = Column(String(32), index=True, nullable=False)
    title = Column(String(255), nullable=False)
    topic = Column(String(128), default="General")
    scheduled_date = Column(String(32), default="")
    duration_mins = Column(Integer, default=45)
    status = Column(String(32), default="pending")  # pending | in_progress | completed
    ai_generated = Column(Boolean, default=False)
    notes = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="study_items")


class LearningResource(Base):
    __tablename__ = "learning_resources"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    resource_type = Column(String(64), index=True)  # tutorial | video | documentation | coding_practice | course | project | interview_prep
    topic = Column(String(128), index=True)
    skill_category = Column(String(64), index=True)
    difficulty = Column(String(32), index=True)  # beginner | intermediate | advanced
    url = Column(String(512), default="")
    description = Column(Text, default="")
    estimated_mins = Column(Integer, default=30)
    is_demo = Column(Boolean, default=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class HackathonEvent(Base):
    __tablename__ = "hackathon_events"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    organizer = Column(String(255), default="")
    mode = Column(String(32), default="hybrid")  # online | offline | hybrid
    deadline = Column(String(64), default="")
    theme = Column(String(128), default="")
    description = Column(Text, default="")
    registration_url = Column(String(512), default="")
    beginner_friendly = Column(Boolean, default=True)
    is_demo = Column(Boolean, default=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class HackathonProjectPlan(Base):
    __tablename__ = "hackathon_project_plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title = Column(String(255), nullable=False)
    problem_statement = Column(Text, nullable=False)
    tech_stack_json = Column(JSON, default=list)
    milestones_json = Column(JSON, default=list)
    pitch_notes = Column(Text, default="")
    ai_generated = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="hackathon_plans")


class Announcement(Base):
    __tablename__ = "announcements"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    body = Column(Text, nullable=False)
    target_module = Column(String(64), default="all")
    priority = Column(String(32), default="normal")  # normal | important
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    context_module = Column(String(64), default="general")
    role = Column(String(32), nullable=False)  # user | assistant
    content = Column(Text, nullable=False)
    citations_json = Column(JSON, default=list)
    ai_mode = Column(String(64), default="rag")
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="chat_messages")


class RewardActivityLog(Base):
    __tablename__ = "reward_activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    activity_name = Column(String(255), nullable=False)
    category = Column(String(64), default="academic")
    status = Column(String(32), default="pending_verification")
    coins_note = Column(String(255), default="Pending institutional rule verification")
    is_simulated = Column(Boolean, default=True)
    verified_rule_ref = Column(String(255), default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="reward_logs")


class VideoLesson(Base):
    __tablename__ = "video_lessons"

    id = Column(Integer, primary_key=True, index=True)
    module_id = Column(String(64), index=True, nullable=False)  # qpa | growth_card | hackathon | coe_growth | coins | mentor | cat | mat
    lesson_type = Column(String(32), default="explanation", index=True)  # explanation | preparation
    category = Column(String(128), index=True, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, default="")
    youtube_url = Column(String(512), default="")
    youtube_video_id = Column(String(32), nullable=True)
    thumbnail_url = Column(String(512), default="")
    duration = Column(String(32), default="")
    difficulty = Column(String(32), default="Beginner", index=True)  # Beginner | Intermediate | Advanced
    source_label = Column(String(128), default="")
    is_official_college = Column(Boolean, default=False)
    practice_resources_json = Column(JSON, default=list)
    sort_order = Column(Integer, default=0)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    progress_records = relationship("VideoProgress", back_populates="video", cascade="all, delete-orphan")


class VideoProgress(Base):
    __tablename__ = "video_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    video_id = Column(Integer, ForeignKey("video_lessons.id", ondelete="CASCADE"), index=True, nullable=False)
    module_id = Column(String(64), index=True, nullable=False)
    completed = Column(Boolean, default=False)
    watch_seconds = Column(Integer, default=0)
    last_watched_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="video_progress")
    video = relationship("VideoLesson", back_populates="progress_records")
