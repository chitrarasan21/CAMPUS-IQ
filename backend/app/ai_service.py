import json
from typing import Any, Dict, List, Optional

import httpx
from sqlalchemy.orm import Session

from .config import (
    GEMINI_API_KEY,
    GEMINI_MODEL,
    LLM_PROVIDER,
    OPENAI_API_KEY,
    OPENAI_BASE_URL,
    OPENAI_MODEL,
)
from .models import (
    InstitutionalConfig,
    MockAssessment,
    PracticeQuestion,
    StudentAttempt,
    StudyPlanItem,
    User,
)
from .rag import retrieve_verified_context


def get_ai_status() -> Dict[str, Any]:
    provider = _select_llm_provider()
    return {
        "configured": provider is not None,
        "provider": provider or "none",
        "model": GEMINI_MODEL if provider == "gemini" else (OPENAI_MODEL if provider == "openai" else "rag-knowledge-engine"),
        "mode_label": "Live LLM + RAG" if provider else "RTC Local RAG Knowledge Engine",
    }


def _select_llm_provider() -> Optional[str]:
    if LLM_PROVIDER == "gemini" and GEMINI_API_KEY:
        return "gemini"
    if LLM_PROVIDER == "openai" and OPENAI_API_KEY:
        return "openai"
    if LLM_PROVIDER == "auto":
        if GEMINI_API_KEY:
            return "gemini"
        if OPENAI_API_KEY:
            return "openai"
    return None


async def _call_llm(system_prompt: str, user_prompt: str, temperature: float = 0.35) -> Optional[str]:
    provider = _select_llm_provider()
    if not provider:
        return None
    try:
        async with httpx.AsyncClient(timeout=35.0) as client:
            if provider == "gemini":
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
                payload = {
                    "system_instruction": {"parts": [{"text": system_prompt}]},
                    "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
                    "generationConfig": {"temperature": temperature, "maxOutputTokens": 1200},
                }
                resp = await client.post(url, json=payload)
                if resp.status_code == 200:
                    data = resp.json()
                    candidates = data.get("candidates", [])
                    if candidates:
                        parts = candidates[0].get("content", {}).get("parts", [])
                        return "".join(p.get("text", "") for p in parts).strip()
            elif provider == "openai":
                url = f"{OPENAI_BASE_URL}/chat/completions"
                payload = {
                    "model": OPENAI_MODEL,
                    "temperature": temperature,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                }
                resp = await client.post(
                    url,
                    headers={"Authorization": f"Bearer {OPENAI_API_KEY}"},
                    json=payload,
                )
                if resp.status_code == 200:
                    data = resp.json()
                    return data["choices"][0]["message"]["content"].strip()
    except Exception:
        return None
    return None


def compute_student_analytics(db: Session, user: User) -> Dict[str, Any]:
    attempts = db.query(StudentAttempt).filter(StudentAttempt.user_id == user.id).all()
    mocks = db.query(MockAssessment).filter(MockAssessment.user_id == user.id).all()
    study_items = db.query(StudyPlanItem).filter(StudyPlanItem.user_id == user.id).all()

    by_track: Dict[str, Dict[str, Any]] = {}
    by_topic: Dict[str, Dict[str, Any]] = {}

    for att in attempts:
        t = by_track.setdefault(att.track, {"total": 0, "correct": 0, "accuracy": 0.0})
        t["total"] += 1
        if att.is_correct:
            t["correct"] += 1

        topic_key = f"{att.track.upper()} · {att.topic}"
        tp = by_topic.setdefault(topic_key, {"track": att.track, "topic": att.topic, "total": 0, "correct": 0, "accuracy": 0.0})
        tp["total"] += 1
        if att.is_correct:
            tp["correct"] += 1

    for t in by_track.values():
        t["accuracy"] = round((t["correct"] / t["total"]) * 100, 1) if t["total"] else 0.0
    for tp in by_topic.values():
        tp["accuracy"] = round((tp["correct"] / tp["total"]) * 100, 1) if tp["total"] else 0.0

    weak_topics = sorted(
        [tp for tp in by_topic.values() if tp["accuracy"] < 70.0],
        key=lambda x: (x["accuracy"], -x["total"]),
    )
    strong_topics = sorted(
        [tp for tp in by_topic.values() if tp["accuracy"] >= 70.0],
        key=lambda x: (-x["accuracy"], -x["total"]),
    )

    completed_study = sum(1 for item in study_items if item.status == "completed")
    study_completion = round((completed_study / len(study_items)) * 100, 1) if study_items else 0.0
    avg_mock = round(sum(m.score_percent for m in mocks) / len(mocks), 1) if mocks else 0.0

    # Check unpracticed tracks
    available_tracks = ["qpa", "cat", "mat", "coe"]
    unpracticed_tracks = [tr for tr in available_tracks if tr not in by_track]

    return {
        "total_attempts": len(attempts),
        "overall_accuracy": round(
            (sum(1 for a in attempts if a.is_correct) / len(attempts)) * 100, 1
        )
        if attempts
        else 0.0,
        "mock_count": len(mocks),
        "avg_mock_score": avg_mock,
        "study_items_total": len(study_items),
        "study_items_completed": completed_study,
        "study_completion_percent": study_completion,
        "by_track": by_track,
        "weak_topics": weak_topics[:5],
        "strong_topics": strong_topics[:5],
        "unpracticed_tracks": unpracticed_tracks,
    }


def _check_institutional_verification(db: Session, query: str, context_module: str) -> List[Dict[str, Any]]:
    q_lower = query.lower()
    target_modules = set()
    if context_module != "general":
        target_modules.add(context_module)
    for kw, mod in [
        ("qpa", "qpa"),
        ("queue", "qpa"),
        ("lock-in", "qpa"),
        ("lock in", "qpa"),
        ("allocation", "qpa"),
        ("earning mode", "qpa"),
        ("growth card", "growth_card"),
        ("spr", "growth_card"),
        ("crr", "growth_card"),
        ("crs", "growth_card"),
        ("coe", "coe_growth"),
        ("coin", "coins"),
        ("reward", "coins"),
        ("cat", "cat"),
        ("mat", "mat"),
    ]:
        if kw in q_lower:
            target_modules.add(mod)

    if not target_modules:
        return []
    configs = (
        db.query(InstitutionalConfig)
        .filter(InstitutionalConfig.module_key.in_(list(target_modules)))
        .all()
    )
    return [
        {
            "module_key": c.module_key,
            "item_key": c.item_key,
            "title": c.title,
            "verification_status": c.verification_status,
            "official_definition": c.official_definition,
        }
        for c in configs
    ]


async def answer_student_question(
    db: Session,
    user: User,
    question: str,
    context_module: str = "general",
) -> Dict[str, Any]:
    # Retrieve strictly verified institutional documents first, then general/demo if needed
    verified_hits = await retrieve_verified_context(
        db, question, module_tag=context_module, top_k=4, include_demo=False
    )
    all_hits = verified_hits
    if len(verified_hits) < 2:
        extra = await retrieve_verified_context(
            db, question, module_tag=context_module, top_k=4, include_demo=True
        )
        seen_ids = {(h["document_id"], h["excerpt"][:40]) for h in verified_hits}
        for h in extra:
            if (h["document_id"], h["excerpt"][:40]) not in seen_ids:
                all_hits.append(h)

    configs = _check_institutional_verification(db, question, context_module)
    analytics = compute_student_analytics(db, user)
    unverified_items = [c for c in configs if c["verification_status"] != "verified"]
    verified_items = [c for c in configs if c["verification_status"] == "verified"]

    system_prompt = (
        "You are CampusIQ AI Personal Mentor, an honest, grounded academic and career advisor for college students.\n"
        "CRITICAL GROUNDING RULES:\n"
        "1. Prioritize ONLY verified institutional knowledge from the provided context.\n"
        "2. NEVER invent coin values, reward rules, earning formulas, SPR/CRR/CRS scoring formulas, QPA portal rules, "
        "or official CAT/MAT full forms, syllabuses, or exam patterns.\n"
        "3. If an institutional item has status 'needs_verification' or is missing from verified context, explicitly state "
        "that it requires official institutional verification from the college/admin before giving exact rules, while still "
        "offering general academic preparation strategies.\n"
        "4. Never encourage cheating or manipulating institutional systems.\n"
        "5. Keep responses structured, encouraging, concise, and actionable."
    )

    context_payload = {
        "student_profile": {
            "name": user.full_name,
            "department": user.department,
            "year": user.academic_year,
            "semester": user.current_semester,
            "skill_level": user.skill_level,
            "interests": user.learning_interests,
            "goals": user.learning_goals,
        },
        "student_analytics": analytics,
        "verified_institutional_configs": verified_items,
        "needs_verification_configs": [
            {"module": c["module_key"], "title": c["title"], "note": c["official_definition"]}
            for c in unverified_items
        ],
        "retrieved_documents": all_hits,
    }

    user_prompt = (
        f"Context Module: {context_module}\n"
        f"Student Question: {question}\n\n"
        f"Grounded Context JSON:\n{json.dumps(context_payload, indent=2)}"
    )

    llm_reply = await _call_llm(system_prompt, user_prompt)
    ai_status = get_ai_status()

    if llm_reply:
        return {
            "answer": llm_reply,
            "citations": [
                {
                    "title": h["title"],
                    "module_tag": h["module_tag"],
                    "source_label": h["source_label"],
                    "is_demo": h["is_demo"],
                    "score": h["score"],
                }
                for h in all_hits
            ],
            "unverified_topics": [c["title"] for c in unverified_items],
            "ai_mode": ai_status["mode_label"],
        }

    # Deterministic grounded RAG fallback (never hallucinates or pretends to be an LLM)
    lines: List[str] = []
    if verified_items:
        lines.append("**Verified Institutional Details:**")
        for item in verified_items[:3]:
            lines.append(f"- **{item['title']}**: {item['official_definition']}")

    if unverified_items:
        lines.append("\n**Needs Official Institutional Verification:**")
        for item in unverified_items[:4]:
            lines.append(
                f"- **{item['title']}** ({item['module_key'].upper()}): Official college rules/formulas have not been uploaded by an Administrator yet, so CampusIQ will not invent figures or policies."
            )

    if all_hits:
        lines.append("\n**Relevant Knowledge Base Excerpts:**")
        for h in all_hits[:3]:
            tag = " [DEMO GUIDE]" if h["is_demo"] else " [VERIFIED]"
            excerpt = h["excerpt"][:280].replace("\n", " ")
            lines.append(f"- **{h['title']}**{tag}: {excerpt}...")

    if analytics["weak_topics"]:
        weak_str = ", ".join(f"{w['topic']} ({w['accuracy']}%)" for w in analytics["weak_topics"][:3])
        lines.append(f"\n**Your Focus Recommendation:** Based on your practice logs, prioritize reviewing: {weak_str}.")
    else:
        lines.append(
            f"\n**Suggested Next Step:** As a {user.skill_level} student in {user.department}, start a quick topic practice set in My QPA, CAT Track, or MAT Track to build baseline performance insights."
        )

    lines.append(
        "\n_Grounded directly in CampusIQ's verified knowledge base and your live performance analytics._"
    )

    return {
        "answer": "\n".join(lines),
        "citations": [
            {
                "title": h["title"],
                "module_tag": h["module_tag"],
                "source_label": h["source_label"],
                "is_demo": h["is_demo"],
                "score": h["score"],
            }
            for h in all_hits
        ],
        "unverified_topics": [c["title"] for c in unverified_items],
        "ai_mode": ai_status["mode_label"],
    }


async def generate_learning_plan(
    db: Session,
    user: User,
    track: str = "general",
    hours_per_week: int = 8,
) -> Dict[str, Any]:
    analytics = compute_student_analytics(db, user)
    weak = [w["topic"] for w in analytics["weak_topics"]]
    interests = user.learning_interests or ["Problem Solving", "Web Development"]

    system_prompt = (
        "Create a realistic, structured 4-step personalized learning plan in markdown for a college student. "
        "Do not invent institutional grading rules or coin rewards."
    )
    user_prompt = json.dumps(
        {
            "track": track,
            "hours_per_week": hours_per_week,
            "profile": {
                "department": user.department,
                "year": user.academic_year,
                "skill_level": user.skill_level,
                "interests": interests,
                "goals": user.learning_goals,
            },
            "weak_topics": weak,
        }
    )
    llm_plan = await _call_llm(system_prompt, user_prompt)
    ai_status = get_ai_status()

    if not llm_plan:
        focus_topics = weak if weak else interests[:3]
        llm_plan = (
            f"### Personalized {track.upper()} Roadmap ({hours_per_week} hrs/week)\n"
            f"- **Week 1 — Foundation & Concept Clarity:** Review core fundamentals in {', '.join(focus_topics[:2])} using verified guides and beginner tutorials (~{max(2, hours_per_week // 3)} hrs).\n"
            f"- **Week 2 — Guided Practice:** Solve 10–15 targeted practice questions in {track.upper() if track != 'general' else 'My QPA'} and log explanations for missed items.\n"
            f"- **Week 3 — Applied Mini-Project / Mock:** Attempt a simulated mock assessment and build a small portfolio artifact aligned with {', '.join(user.career_interests or ['Software Engineering'])}.\n"
            f"- **Week 4 — Review & Weakness Closure:** Re-test weak topics until accuracy exceeds 75%, then plan next month's goal.\n\n"
            "_Generated from your academic profile and real-time practice analytics._"
        )

    return {"plan_markdown": llm_plan, "ai_mode": ai_status["mode_label"]}


async def generate_hackathon_ideas(
    user: User,
    theme: str,
    team_size: int = 3,
    skill_focus: str = "Full-Stack + AI",
) -> Dict[str, Any]:
    system_prompt = (
        "You are an AI Hackathon Mentor. Return a JSON array of 3 practical, beginner-friendly-to-intermediate "
        "hackathon project ideas matching the theme, team size, and skill focus. Each object must have keys: "
        "title, problem_statement, solution_summary, tech_stack (array of strings), milestones (array of 4 strings), pitch_hook."
    )
    user_prompt = (
        f"Theme: {theme}\nTeam size: {team_size}\nSkill focus: {skill_focus}\n"
        f"Student department: {user.department}, skill level: {user.skill_level}"
    )
    raw = await _call_llm(system_prompt, user_prompt, temperature=0.6)
    ai_status = get_ai_status()
    ideas = None
    if raw:
        try:
            start = raw.find("[")
            end = raw.rfind("]")
            if start != -1 and end != -1:
                ideas = json.loads(raw[start : end + 1])
        except Exception:
            ideas = None

    if not ideas:
        clean_theme = theme.strip() or "Campus Productivity & Student Success"
        ideas = [
            {
                "title": f"{clean_theme}: Smart Study Buddy",
                "problem_statement": f"Students struggle to organize study materials and spot weak topics quickly within {clean_theme}.",
                "solution_summary": "A focused web app that converts uploaded lecture notes into interactive flashcards, spaced-repetition quizzes, and readiness insights.",
                "tech_stack": ["React", "TypeScript", "FastAPI", "SQLite/PostgreSQL", "LLM API"],
                "milestones": [
                    "Hours 0-4: Define core user flow & build note upload + parser",
                    "Hours 4-12: Build quiz generator & interactive flashcard UI",
                    "Hours 12-18: Add progress tracker & weakness summary chart",
                    "Hours 18-24: Polish demo data, test edge cases, rehearse 3-min pitch",
                ],
                "pitch_hook": f"Turn 50 pages of scattered {clean_theme} notes into a 10-minute adaptive practice sprint.",
            },
            {
                "title": f"{clean_theme}: Peer Skill-Match & Micro-Projects",
                "problem_statement": "First- and second-year students often want to build real projects or join hackathons but struggle to find teammates with complementary skills.",
                "solution_summary": "A lightweight team-formation and project scoping tool that pairs students by skill level, availability, and problem interest.",
                "tech_stack": ["React", "Tailwind CSS", "Python FastAPI", "JSON/SQLite"],
                "milestones": [
                    "Hours 0-4: Create skill profile schema and matching logic",
                    "Hours 4-12: Build interactive team board & project scope cards",
                    "Hours 12-18: Add starter milestone templates & role checklist",
                    "Hours 18-24: Seed realistic demo profiles and record live walkthrough",
                ],
                "pitch_hook": "Stop spending the first 4 hours of a hackathon looking for a teammate — match in 60 seconds.",
            },
            {
                "title": f"{clean_theme}: Accessible Campus Companion",
                "problem_statement": f"Important information around {clean_theme} is fragmented across PDFs and announcements, leaving beginners overwhelmed.",
                "solution_summary": "A searchable, verified Q&A hub with guided checklists and plain-language summaries.",
                "tech_stack": ["React", "FastAPI", "TF-IDF/Vector RAG", "Tailwind CSS"],
                "milestones": [
                    "Hours 0-4: Collect sample public guides and build chunk search",
                    "Hours 4-12: Build Q&A interface with source citations",
                    "Hours 12-18: Add step-by-step interactive checklist view",
                    "Hours 18-24: Prepare live demo script & judge Q&A slides",
                ],
                "pitch_hook": "Every answer backed by a cited document — zero guesswork for students.",
            },
        ]

    return {"ideas": ideas, "ai_mode": ai_status["mode_label"]}


async def solve_doubt(db: Session, doubt: str, topic: str = "General") -> Dict[str, Any]:
    hits = await retrieve_verified_context(db, f"{topic} {doubt}", top_k=3, include_demo=True)
    system_prompt = (
        "You are an encouraging technical tutor. Explain the student's doubt step-by-step with a clear intuition, "
        "a concise example, and one practice check. Never invent unverified college policies."
    )
    user_prompt = f"Topic: {topic}\nStudent Doubt: {doubt}\nRelevant context: {json.dumps(hits)}"
    reply = await _call_llm(system_prompt, user_prompt)
    ai_status = get_ai_status()
    if not reply:
        reply = (
            f"### Step-by-Step Breakdown ({topic})\n"
            f"1. **Core Idea:** Break '{doubt[:120]}' into inputs, rules/constraints, and expected output.\n"
            "2. **Common Pitfall:** Verify edge cases (empty inputs, boundary values, or missing definitions) before optimizing.\n"
            "3. **How to Practice:** Write down one small concrete example by hand, trace each step, then verify with a practice question.\n"
        )
        if hits:
            reply += f"\n**Related Guide Found:** _{hits[0]['title']}_ — {hits[0]['excerpt'][:220]}..."
    return {"explanation": reply, "citations": hits, "ai_mode": ai_status["mode_label"]}


async def summarize_document_text(title: str, content: str) -> Dict[str, Any]:
    snippet = content.strip()[:8000]
    system_prompt = (
        "Summarize the provided academic or institutional document into: "
        "(1) Executive Summary (2-3 sentences), (2) Key Points (bullets), and (3) Student Action Items. "
        "Only state facts present in the text."
    )
    reply = await _call_llm(system_prompt, f"Title: {title}\n\nDocument:\n{snippet}")
    ai_status = get_ai_status()
    if not reply:
        sentences = [s.strip() for s in snippet.replace("\n", " ").split(".") if len(s.strip()) > 25]
        key_bullets = sentences[:5] if sentences else [snippet[:240]]
        reply = (
            f"### Summary: {title}\n"
            f"**Overview:** Extracted from {len(snippet)} characters of source text.\n\n"
            "**Key Points:**\n"
            + "\n".join(f"- {s}." for s in key_bullets)
            + "\n\n**Recommended Action:** Review each requirement above and confirm whether an Admin has marked this document as Verified."
        )
    return {"summary": reply, "ai_mode": ai_status["mode_label"]}


async def generate_daily_recommendations(
    db: Session,
    user: User,
    analytics: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    if analytics is None:
        analytics = compute_student_analytics(db, user)
    questions_count = db.query(PracticeQuestion).count()
    ai_status = get_ai_status()

    recs: List[Dict[str, str]] = []
    if analytics["weak_topics"]:
        top_weak = analytics["weak_topics"][0]
        recs.append(
            {
                "title": f"Strengthen {top_weak['topic']} ({top_weak['track'].upper()})",
                "reason": f"Current accuracy is {top_weak['accuracy']}% across {top_weak['total']} attempts.",
                "target_module": top_weak["track"],
                "action_label": "Practice Weak Topic",
            }
        )
    if analytics["unpracticed_tracks"]:
        tr = analytics["unpracticed_tracks"][0]
        recs.append(
            {
                "title": f"Complete Baseline Check in {tr.upper()}",
                "reason": f"You haven't logged practice attempts in {tr.upper()} yet.",
                "target_module": tr,
                "action_label": f"Open {tr.upper()} Track",
            }
        )
    recs.append(
        {
            "title": "Explore Hackathon Idea Generator",
            "reason": f"Tailor a beginner-friendly project around {', '.join(user.career_interests or ['AI & Web'])} to build portfolio proof.",
            "target_module": "hackathon",
            "action_label": "Open Hackathon Hub",
        }
    )
    recs.append(
        {
            "title": "Review Verified Campus Terminology",
            "reason": "Ask the AI Personal Mentor what institutional docs are verified vs. pending for QPA, Growth Card, and Coins.",
            "target_module": "mentor",
            "action_label": "Ask AI Mentor",
        }
    )

    insight_summary = (
        f"You have completed {analytics['total_attempts']} practice questions ({analytics['overall_accuracy']}% accuracy) "
        f"and {analytics['study_items_completed']}/{analytics['study_items_total']} study tasks. "
        f"Bank has {questions_count} practice items available."
    )
    return {
        "recommendations": recs[:4],
        "insight_summary": insight_summary,
        "analytics": analytics,
        "ai_mode": ai_status["mode_label"],
    }
