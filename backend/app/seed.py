import os
import secrets
from datetime import date, timedelta
from sqlalchemy.orm import Session

from .auth import hash_password
from .config import APP_ENV
from .models import (
    Announcement,
    DocumentChunk,
    HackathonEvent,
    InstitutionalConfig,
    KnowledgeDocument,
    LearningResource,
    MockAssessment,
    PracticeQuestion,
    RewardActivityLog,
    StudentAttempt,
    StudyPlanItem,
    User,
)
from .rag import chunk_text, tokenize
from .video_seed import seed_videos_if_empty
from collections import Counter


def seed_database(db: Session) -> None:
    if db.query(User).count() > 0:
        return

    # 1. Demo Users (only seeded outside production, using env passwords or ephemeral non-reusable random tokens)
    student_pw = os.getenv("DEMO_STUDENT_PASSWORD", "").strip()
    admin_pw = os.getenv("DEMO_ADMIN_PASSWORD", "").strip()
    if APP_ENV == "production" and (not student_pw or not admin_pw):
        return

    student = User(
        email="student@campusiq.edu",
        password_hash=hash_password(student_pw or secrets.token_urlsafe(24)),
        role="student",
        full_name="Aarav Sharma",
        department="Computer Science & Engineering · Rathinam Technical Campus",
        academic_year="2nd Year",
        current_semester="Semester 4",
        skill_level="Intermediate",
        learning_interests=["Data Structures", "Full-Stack Web", "Applied AI", "System Design"],
        career_interests=["Software Engineer", "AI Product Builder"],
        learning_goals="Excel in QPA & Growth Card milestones, strengthen CAT/MAT readiness, and build an impactful hackathon project at Rathinam Technical Campus.",
        data_consent=True,
        demo_mode=True,
    )
    admin = User(
        email="admin@campusiq.edu",
        password_hash=hash_password(admin_pw or secrets.token_urlsafe(24)),
        role="admin",
        full_name="Dr. Meera Krishnan",
        department="Academic & Student Development Cell",
        academic_year="Faculty / Admin",
        current_semester="All",
        skill_level="Administrator",
        learning_interests=["Curriculum Alignment", "Student Outcomes"],
        career_interests=["Academic Governance"],
        learning_goals="Verify official institutional policies and curate high-signal preparation tracks.",
        data_consent=True,
        demo_mode=False,
    )
    db.add_all([student, admin])
    db.commit()
    db.refresh(student)
    db.refresh(admin)

    # 2. Institutional Configurations (Strict verification guardrails — NO invented rules/formulas/coin values)
    configs = [
        # QPA Portal Concepts
        InstitutionalConfig(
            module_key="qpa",
            item_key="qpa_overview",
            title="QPA Meaning & Purpose",
            verification_status="needs_verification",
            official_definition="Institutional QPA definition and eligibility criteria are awaiting upload of official college documentation by an Administrator.",
            metadata_json={"portal_concept": "Core module overview", "required_doc": "Official QPA Student Handbook"},
            updated_by=admin.id,
        ),
        InstitutionalConfig(
            module_key="qpa",
            item_key="queue_status",
            title="Queue Status",
            verification_status="needs_verification",
            official_definition="Portal concept visible in reference screenshots. Exact queue ordering, wait conditions, and reset rules require verified college documentation.",
            metadata_json={"demo_placeholder_label": "Demo State: Active / Pending Slot", "required_doc": "QPA Portal Operations Guide"},
            updated_by=admin.id,
        ),
        InstitutionalConfig(
            module_key="qpa",
            item_key="lock_in",
            title="Lock-in",
            verification_status="needs_verification",
            official_definition="Portal concept visible in reference screenshots. Exact lock-in duration, commitment rules, and cancellation conditions must be verified by an Administrator.",
            metadata_json={"demo_placeholder_label": "Demo State: Unlocked", "required_doc": "QPA Lock-in Policy"},
            updated_by=admin.id,
        ),
        InstitutionalConfig(
            module_key="qpa",
            item_key="earning_mode",
            title="Earning Mode",
            verification_status="needs_verification",
            official_definition="Portal concept visible in reference screenshots. Official rules explaining when earning mode activates or pauses are pending institutional verification.",
            metadata_json={"demo_placeholder_label": "Demo State: Standard Practice", "required_doc": "QPA Earning Mode Specification"},
            updated_by=admin.id,
        ),
        InstitutionalConfig(
            module_key="qpa",
            item_key="reward_history",
            title="Reward History",
            verification_status="needs_verification",
            official_definition="Portal concept visible in reference screenshots. Official settlement timelines and audit rules require institutional documentation.",
            metadata_json={"demo_placeholder_label": "Simulated / Demo History Only", "required_doc": "Reward Audit Policy"},
            updated_by=admin.id,
        ),
        InstitutionalConfig(
            module_key="qpa",
            item_key="allocation_status",
            title="Allocation Status",
            verification_status="needs_verification",
            official_definition="Portal concept visible in reference screenshots. Official seat/task allocation criteria are pending Administrator verification.",
            metadata_json={"demo_placeholder_label": "Demo State: Pending Verification", "required_doc": "Allocation Policy PDF"},
            updated_by=admin.id,
        ),
        # Growth Card (SPR, CRR, CRS — never invent formulas)
        InstitutionalConfig(
            module_key="growth_card",
            item_key="spr",
            title="SPR (Metric Definition Pending)",
            verification_status="needs_verification",
            official_definition="Official full form, calculation formula, and weightage for SPR have NOT been provided yet. CampusIQ will not invent scoring formulas.",
            metadata_json={"formula_verified": False, "components": ["Pending Admin Input"]},
            updated_by=admin.id,
        ),
        InstitutionalConfig(
            module_key="growth_card",
            item_key="crr",
            title="CRR (Metric Definition Pending)",
            verification_status="needs_verification",
            official_definition="Official full form, calculation formula, and thresholds for CRR have NOT been provided yet. Upload official Growth Card documentation in Admin Dashboard.",
            metadata_json={"formula_verified": False, "components": ["Pending Admin Input"]},
            updated_by=admin.id,
        ),
        InstitutionalConfig(
            module_key="growth_card",
            item_key="crs",
            title="CRS (Metric Definition Pending)",
            verification_status="needs_verification",
            official_definition="Official full form, calculation formula, and career readiness criteria for CRS have NOT been provided yet.",
            metadata_json={"formula_verified": False, "components": ["Pending Admin Input"]},
            updated_by=admin.id,
        ),
        InstitutionalConfig(
            module_key="growth_card",
            item_key="skill_passport",
            title="Skill Passport & Community Participation",
            verification_status="needs_verification",
            official_definition="General guidance on building a verified skill portfolio and ethical community participation is active; institutional badge rules await verification.",
            metadata_json={"formula_verified": False},
            updated_by=admin.id,
        ),
        # COE Growth (configurable)
        InstitutionalConfig(
            module_key="coe_growth",
            item_key="coe_overview",
            title="COE Growth Framework & Rules",
            verification_status="needs_verification",
            official_definition="Center of Excellence (COE) tracks, qualifying activities, and institutional review rubrics are configurable by your Administrator once official guidelines are uploaded.",
            metadata_json={"configurable_tracks": ["Technical Mastery (Demo)", "Applied Innovation (Demo)", "Peer Mentorship (Demo)"]},
            updated_by=admin.id,
        ),
        # Coins & Rewards (never invent coin values or reward rules)
        InstitutionalConfig(
            module_key="coins",
            item_key="coin_system_rules",
            title="Institutional Coin & Reward Policy",
            verification_status="needs_verification",
            official_definition="Official coin values, earning caps, redemption rules, and eligible activities have NOT been uploaded yet. CampusIQ never fabricates coin amounts or encourages system manipulation.",
            metadata_json={"verified_rules_count": 0, "integrity_policy": "Only legitimate academic, skill, and approved campus activities count."},
            updated_by=admin.id,
        ),
        # CAT Track (institution-specific, never assume external CAT)
        InstitutionalConfig(
            module_key="cat",
            item_key="cat_official_spec",
            title="CAT Track Specification (Institution-Specific)",
            verification_status="needs_verification",
            official_definition="CAT is an institution-specific term in this platform. Its official full form, examination pattern, duration, and syllabus must be published by an Administrator.",
            metadata_json={
                "full_form": "Pending Institutional Verification",
                "exam_pattern": "Configurable by Admin (Demo practice uses 5-question sample sprints)",
                "syllabus_topics": ["Analytical Logic (Demo)", "Quantitative Foundations (Demo)", "Structured Problem Solving (Demo)", "Data Interpretation (Demo)"],
            },
            updated_by=admin.id,
        ),
        # MAT Track (completely independent from CAT)
        InstitutionalConfig(
            module_key="mat",
            item_key="mat_official_spec",
            title="MAT Track Specification (Institution-Specific)",
            verification_status="needs_verification",
            official_definition="MAT is an independent institution-specific track separate from CAT. Its official full form, syllabus, and assessment rules must be published by an Administrator.",
            metadata_json={
                "full_form": "Pending Institutional Verification",
                "exam_pattern": "Configurable by Admin (Independent from CAT)",
                "syllabus_topics": ["Applied Computing Logic (Demo)", "Technical Comprehension (Demo)", "Systems & Debugging (Demo)", "Quantitative Modeling (Demo)"],
            },
            updated_by=admin.id,
        ),
    ]
    db.add_all(configs)
    db.commit()

    # 3. Knowledge Base Documents (Verified General Guides + Clearly Labeled Demo Placeholders)
    docs_data = [
        {
            "title": "Hackathon Beginner Participation & Pitching Handbook",
            "module_tag": "hackathon",
            "category": "guide",
            "source_label": "CampusIQ Verified Skill Guide",
            "status": "verified",
            "is_demo": False,
            "content": (
                "A hackathon is a time-boxed invention sprint (typically 24 to 48 hours) where small teams collaborate to solve a real problem with a working prototype. "
                "Common formats include campus internal hackathons, national smart-governance/industry challenges, thematic AI/fintech sprints, and open-source buildathons. "
                "To succeed as a beginner: (1) Form a balanced team of 2-4 with complementary roles (frontend/UI, backend/API, domain/pitch). "
                "(2) Analyze the problem statement deeply before writing code—identify one primary user and one core pain point. "
                "(3) Scope an MVP you can demo live within 70% of the available time, leaving 30% for integration, edge cases, and pitch rehearsal. "
                "(4) Structure your 3-minute pitch around: Problem -> Why Now -> Live Demo -> Architecture & Feasibility -> Next Steps."
            ),
        },
        {
            "title": "Ethical Skill Building & Academic Integrity Guide",
            "module_tag": "coins",
            "category": "policy_guide",
            "source_label": "CampusIQ Verified Integrity Guide",
            "status": "verified",
            "is_demo": False,
            "content": (
                "Sustainable career growth comes from genuine skill mastery, verified project artifacts, consistent practice, and honest participation. "
                "CampusIQ strictly enforces academic integrity: students must never attempt to game queues, submit plagiarized code, fake attendance, or manipulate institutional coin/reward systems. "
                "Official coin values and reward rules are only displayed after an authorized Administrator uploads verified institutional policy documents."
            ),
        },
        {
            "title": "QPA Preparation Methodology (General Technical Practice Guide)",
            "module_tag": "qpa",
            "category": "study_guide",
            "source_label": "CampusIQ General Study Guide (Non-Policy)",
            "status": "verified",
            "is_demo": False,
            "content": (
                "Effective preparation for technical and academic assessments follows a 4-stage loop: "
                "1) Diagnostic check across core CS fundamentals (arrays, hashing, recursion, SQL, OS/networking basics). "
                "2) Focused 45-minute concept blocks with handwritten trace examples. "
                "3) Timed topic-wise practice and coding dry-runs. "
                "4) Post-mock error log review to isolate weak topics. "
                "Note: Specific institutional QPA portal mechanics (Queue status, Lock-in, Earning mode, Reward history, Allocation status) require official college documentation."
            ),
        },
        {
            "title": "[DEMO PLACEHOLDER] Sample Institutional FAQ Template",
            "module_tag": "general",
            "category": "template",
            "source_label": "Demo Template (Replace with Official College PDF)",
            "status": "verified",
            "is_demo": True,
            "content": (
                "DEMO NOTICE: This is a placeholder template demonstrating how CampusIQ RAG cites institutional handbooks. "
                "Administrators can upload official college circulars, QPA rules, Growth Card metric definitions (SPR, CRR, CRS), "
                "CAT & MAT official syllabuses, COE Growth rules, and Coins & Rewards policies in the Admin Dashboard."
            ),
        },
    ]

    for d in docs_data:
        doc = KnowledgeDocument(
            title=d["title"],
            module_tag=d["module_tag"],
            category=d["category"],
            source_label=d["source_label"],
            content=d["content"],
            status=d["status"],
            is_demo=d["is_demo"],
            uploaded_by=admin.id,
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)
        for idx, piece in enumerate(chunk_text(doc.content)):
            db.add(
                DocumentChunk(
                    document_id=doc.id,
                    chunk_index=idx,
                    content=piece,
                    tokens_json=dict(Counter(tokenize(piece))),
                )
            )
    db.commit()

    # 4. Practice Questions (Strictly separated per track: QPA, CAT, MAT, COE; labeled is_demo=True)
    questions = [
        # QPA Track (CS / Technical + Coding)
        PracticeQuestion(
            track="qpa",
            topic="Data Structures & Hashing",
            difficulty="beginner",
            question_type="mcq",
            prompt="[Demo] Which data structure provides O(1) average-case lookup time for checking whether an element already exists in a collection?",
            options_json=["Linked List", "Hash Set", "Binary Search Tree (unbalanced)", "Stack"],
            correct_answer="Hash Set",
            explanation="A Hash Set maps keys via a hash function to buckets, achieving O(1) average-case membership lookup.",
            is_demo=True,
            created_by=admin.id,
        ),
        PracticeQuestion(
            track="qpa",
            topic="Algorithms & Complexity",
            difficulty="intermediate",
            question_type="mcq",
            prompt="[Demo] What is the time complexity of Binary Search on a sorted array of N elements?",
            options_json=["O(N)", "O(log N)", "O(N log N)", "O(1)"],
            correct_answer="O(log N)",
            explanation="Each comparison halves the remaining search interval, yielding O(log N) steps.",
            is_demo=True,
            created_by=admin.id,
        ),
        PracticeQuestion(
            track="qpa",
            topic="SQL & Databases",
            difficulty="beginner",
            question_type="mcq",
            prompt="[Demo] Which SQL clause filters grouped aggregate results (such as COUNT(*) > 3)?",
            options_json=["WHERE", "GROUP BY", "HAVING", "ORDER BY"],
            correct_answer="HAVING",
            explanation="WHERE filters rows before grouping, whereas HAVING filters groups created by GROUP BY.",
            is_demo=True,
            created_by=admin.id,
        ),
        PracticeQuestion(
            track="qpa",
            topic="Coding Exercise: Two Sum",
            difficulty="beginner",
            question_type="coding",
            prompt="[Demo Coding] Complete the logic: Given nums = [2, 7, 11, 15] and target = 9, which single-pass technique avoids an O(N^2) nested loop?",
            options_json=[
                "Store seen values -> indices in a dictionary and check (target - num)",
                "Sort twice and return random indices",
                "Use recursion without memoization",
                "Compare every element only with index 0",
            ],
            correct_answer="Store seen values -> indices in a dictionary and check (target - num)",
            explanation="Using a hash map of value -> index lets you look up the complement (target - num) in O(1) average time, giving O(N) overall.",
            starter_code="def two_sum(nums, target):\n    seen = {}\n    for i, x in enumerate(nums):\n        if target - x in seen:\n            return [seen[target - x], i]\n        seen[x] = i",
            is_demo=True,
            created_by=admin.id,
        ),
        # CAT Track (Institution-configurable Demo Practice — independent from MAT)
        PracticeQuestion(
            track="cat",
            topic="Analytical Logic (Demo)",
            difficulty="beginner",
            question_type="mcq",
            prompt="[CAT Demo] If all verified workshops grant completion certificates and Session A is a verified workshop, which conclusion is strictly valid?",
            options_json=[
                "Session A grants a completion certificate",
                "Only Session A grants certificates",
                "All certificates are for workshops",
                "Session A requires an exam",
            ],
            correct_answer="Session A grants a completion certificate",
            explanation="By universal instantiation: All X have property P, and Session A is X, therefore Session A has property P.",
            is_demo=True,
            created_by=admin.id,
        ),
        PracticeQuestion(
            track="cat",
            topic="Quantitative Foundations (Demo)",
            difficulty="intermediate",
            question_type="mcq",
            prompt="[CAT Demo] A student raises their mock score from 60 to 75. What is the percentage increase?",
            options_json=["15%", "20%", "25%", "30%"],
            correct_answer="25%",
            explanation="Percentage increase = ((75 - 60) / 60) * 100 = (15 / 60) * 100 = 25%.",
            is_demo=True,
            created_by=admin.id,
        ),
        PracticeQuestion(
            track="cat",
            topic="Data Interpretation (Demo)",
            difficulty="intermediate",
            question_type="mcq",
            prompt="[CAT Demo] Across 4 weekly quizzes with scores 70, 80, 75, and 95, what is the arithmetic mean?",
            options_json=["78", "80", "82", "85"],
            correct_answer="80",
            explanation="(70 + 80 + 75 + 95) / 4 = 320 / 4 = 80.",
            is_demo=True,
            created_by=admin.id,
        ),
        PracticeQuestion(
            track="cat",
            topic="Structured Problem Solving (Demo)",
            difficulty="advanced",
            question_type="mcq",
            prompt="[CAT Demo] A study sprint splits 180 minutes in the ratio 2:3:1 across Theory, Practice, and Review. How many minutes go to Practice?",
            options_json=["60 mins", "75 mins", "90 mins", "105 mins"],
            correct_answer="90 mins",
            explanation="Total parts = 2 + 3 + 1 = 6. Each part = 180 / 6 = 30 mins. Practice (3 parts) = 90 mins.",
            is_demo=True,
            created_by=admin.id,
        ),
        # MAT Track (Completely Separate from CAT!)
        PracticeQuestion(
            track="mat",
            topic="Applied Computing Logic (Demo)",
            difficulty="beginner",
            question_type="mcq",
            prompt="[MAT Demo] Which HTTP status code indicates that a request succeeded and a new resource was created?",
            options_json=["200 OK", "201 Created", "401 Unauthorized", "404 Not Found"],
            correct_answer="201 Created",
            explanation="HTTP 201 Created confirms that the request succeeded and resulted in one or more new resources being created.",
            is_demo=True,
            created_by=admin.id,
        ),
        PracticeQuestion(
            track="mat",
            topic="Systems & Debugging (Demo)",
            difficulty="intermediate",
            question_type="mcq",
            prompt="[MAT Demo] An API endpoint intermittently returns 500 under concurrent requests when sharing a mutable global list without locks. What is the root cause?",
            options_json=["CSS overflow", "Race condition on shared mutable state", "Static typing", "DNS caching"],
            correct_answer="Race condition on shared mutable state",
            explanation="Concurrent unsynchronized writes to shared mutable state cause race conditions and unpredictable failures.",
            is_demo=True,
            created_by=admin.id,
        ),
        PracticeQuestion(
            track="mat",
            topic="Technical Comprehension (Demo)",
            difficulty="beginner",
            question_type="mcq",
            prompt="[MAT Demo] Why should API keys and database credentials never be embedded in frontend React code?",
            options_json=[
                "Frontend code is slower to parse strings",
                "Browser bundles are publicly inspectable by any user",
                "Tailwind strips environment variables",
                "HTTP does not support headers from browsers",
            ],
            correct_answer="Browser bundles are publicly inspectable by any user",
            explanation="Anything shipped to the browser can be viewed in DevTools or network logs; secrets must stay on the backend.",
            is_demo=True,
            created_by=admin.id,
        ),
        PracticeQuestion(
            track="mat",
            topic="Quantitative Modeling (Demo)",
            difficulty="intermediate",
            question_type="mcq",
            prompt="[MAT Demo] If a batch job processes 40 records per second and latency adds a fixed 2-second setup overhead, how long does 400 records take?",
            options_json=["10 seconds", "12 seconds", "14 seconds", "8 seconds"],
            correct_answer="12 seconds",
            explanation="Processing time = 400 / 40 = 10s, plus 2s overhead = 12 seconds.",
            is_demo=True,
            created_by=admin.id,
        ),
        # COE Growth Practice
        PracticeQuestion(
            track="coe",
            topic="Applied Engineering Mastery (Demo)",
            difficulty="intermediate",
            question_type="mcq",
            prompt="[COE Demo] When documenting an applied research or engineering project for review, which artifact most effectively proves reproducibility?",
            options_json=[
                "Only a slide deck with screenshots",
                "A clean README with setup steps, architecture diagram, and runnable tests",
                "A single zipped binary without source",
                "Verbal summary only",
            ],
            correct_answer="A clean README with setup steps, architecture diagram, and runnable tests",
            explanation="Reproducible documentation with setup instructions, architecture context, and automated tests validates engineering rigor.",
            is_demo=True,
            created_by=admin.id,
        ),
    ]
    db.add_all(questions)
    db.commit()

    # 5. Seed initial demo student attempts & mock assessment & study plan (clearly marked is_simulated=True)
    q_list = db.query(PracticeQuestion).all()
    if len(q_list) >= 6:
        db.add_all([
            StudentAttempt(
                user_id=student.id,
                track="qpa",
                topic="Data Structures & Hashing",
                question_id=q_list[0].id,
                submitted_answer=q_list[0].correct_answer,
                is_correct=True,
                score=100.0,
                time_spent_sec=35,
                is_simulated=True,
            ),
            StudentAttempt(
                user_id=student.id,
                track="qpa",
                topic="Algorithms & Complexity",
                question_id=q_list[1].id,
                submitted_answer="O(N)",
                is_correct=False,
                score=0.0,
                time_spent_sec=52,
                is_simulated=True,
            ),
            StudentAttempt(
                user_id=student.id,
                track="cat",
                topic="Quantitative Foundations (Demo)",
                question_id=q_list[5].id,
                submitted_answer="20%",
                is_correct=False,
                score=0.0,
                time_spent_sec=48,
                is_simulated=True,
            ),
        ])
        db.add(
            MockAssessment(
                user_id=student.id,
                track="qpa",
                title="[Simulated Demo] QPA Foundation Check #1",
                total_questions=4,
                correct_count=3,
                score_percent=75.0,
                topic_breakdown_json={"Data Structures & Hashing": 100, "Algorithms & Complexity": 50, "SQL & Databases": 100},
                is_simulated=True,
            )
        )

    today = date.today()
    db.add_all([
        StudyPlanItem(
            user_id=student.id,
            track="qpa",
            title="Review Binary Search & Big-O Complexity",
            topic="Algorithms & Complexity",
            scheduled_date=today.isoformat(),
            duration_mins=45,
            status="in_progress",
            ai_generated=True,
            notes="Focus on loop invariants and boundary conditions.",
        ),
        StudyPlanItem(
            user_id=student.id,
            track="cat",
            title="Complete CAT Demo Quantitative Foundations Set",
            topic="Quantitative Foundations (Demo)",
            scheduled_date=(today + timedelta(days=1)).isoformat(),
            duration_mins=30,
            status="pending",
            ai_generated=True,
            notes="Track configurable by Admin once official syllabus is published.",
        ),
        StudyPlanItem(
            user_id=student.id,
            track="mat",
            title="Practice MAT Demo Systems & Debugging",
            topic="Systems & Debugging (Demo)",
            scheduled_date=(today + timedelta(days=2)).isoformat(),
            duration_mins=40,
            status="pending",
            ai_generated=False,
            notes="Independent MAT track preparation.",
        ),
    ])

    # 6. Learning Resources
    resources = [
        LearningResource(
            title="Visualizing Algorithms & Data Structures",
            resource_type="tutorial",
            topic="Data Structures",
            skill_category="Core CS",
            difficulty="beginner",
            url="https://visualgo.net",
            description="Step-by-step interactive visualizations for arrays, trees, graphs, and sorting.",
            estimated_mins=35,
            is_demo=False,
            created_by=admin.id,
        ),
        LearningResource(
            title="FastAPI Official Tutorial & User Guide",
            resource_type="documentation",
            topic="Backend APIs",
            skill_category="Web Development",
            difficulty="intermediate",
            url="https://fastapi.tiangolo.com/tutorial/",
            description="Build typed, high-performance Python REST APIs with automatic OpenAPI docs.",
            estimated_mins=60,
            is_demo=False,
            created_by=admin.id,
        ),
        LearningResource(
            title="SQLBolt: Interactive SQL Lessons",
            resource_type="coding_practice",
            topic="SQL & Databases",
            skill_category="Databases",
            difficulty="beginner",
            url="https://sqlbolt.com",
            description="Browser-based interactive SQL exercises covering joins, aggregates, and HAVING.",
            estimated_mins=45,
            is_demo=False,
            created_by=admin.id,
        ),
        LearningResource(
            title="React & TypeScript Crash Course",
            resource_type="video",
            topic="Frontend Engineering",
            skill_category="Web Development",
            difficulty="beginner",
            url="https://react.dev/learn",
            description="Component state, props, hooks, and clean UI architecture patterns.",
            estimated_mins=50,
            is_demo=False,
            created_by=admin.id,
        ),
        LearningResource(
            title="Build a RAG Document Q&A Micro-App",
            resource_type="project",
            topic="Applied AI & RAG",
            skill_category="AI Engineering",
            difficulty="intermediate",
            url="https://github.com/topics/retrieval-augmented-generation",
            description="Project blueprint: chunk documents, compute embeddings/TF-IDF, and cite sources honestly.",
            estimated_mins=120,
            is_demo=False,
            created_by=admin.id,
        ),
        LearningResource(
            title="Tech Interview Handbook: Coding & Behavioral Prep",
            resource_type="interview_prep",
            topic="Interview Readiness",
            skill_category="Career Prep",
            difficulty="intermediate",
            url="https://www.techinterviewhandbook.org/",
            description="Structured patterns for coding interviews, resume review, and STAR behavioral stories.",
            estimated_mins=55,
            is_demo=False,
            created_by=admin.id,
        ),
        LearningResource(
            title="CS50x: Introduction to Computer Science",
            resource_type="course",
            topic="Computer Science Foundations",
            skill_category="Core CS",
            difficulty="beginner",
            url="https://cs50.harvard.edu/x/",
            description="Comprehensive foundation covering C, Python, SQL, web apps, and algorithmic thinking.",
            estimated_mins=180,
            is_demo=False,
            created_by=admin.id,
        ),
    ]
    db.add_all(resources)

    # 7. Hackathon Events (clearly labeled Demo)
    db.add_all([
        HackathonEvent(
            title="RTC Campus Innovation Sprint 2026 (Sample)",
            organizer="Rathinam Technical Campus · Innovation & Developer Cell",
            mode="hybrid",
            deadline=(today + timedelta(days=14)).isoformat(),
            theme="AI for Student Productivity & Smart Campus",
            description="24-hour beginner-friendly campus hackathon at Rathinam Technical Campus. Form teams of 2-4 and ship a working prototype.",
            registration_url="https://mlh.io",
            beginner_friendly=True,
            is_demo=True,
            created_by=admin.id,
        ),
        HackathonEvent(
            title="Coimbatore Inter-College Civic & Sustainability Buildathon (Sample)",
            organizer="Regional Engineering Consortium",
            mode="online",
            deadline=(today + timedelta(days=28)).isoformat(),
            theme="Clean Campus, Energy Analytics & Civic Workflows",
            description="Open thematic hackathon welcoming first-time builders with mentorship office hours.",
            registration_url="https://devpost.com",
            beginner_friendly=True,
            is_demo=True,
            created_by=admin.id,
        ),
    ])

    # 8. Announcements
    db.add_all([
        Announcement(
            title="Rathinam Technical Campus · CampusIQ Ready",
            body="Demo practice tracks and sample layouts are active for Rathinam Technical Campus. Official QPA portal rules, Growth Card formulas (SPR/CRR/CRS), Coins policy, COE rules, and CAT/MAT syllabuses will display 'Verified' once uploaded by an Administrator.",
            target_module="all",
            priority="important",
            created_by=admin.id,
        ),
        Announcement(
            title="Beginner Hackathon Prep & Idea Scoping",
            body="Use the Hackathon Hub AI Idea Generator to scope a 24-hour MVP before forming your team for RTC Innovation Sprint.",
            target_module="hackathon",
            priority="normal",
            created_by=admin.id,
        ),
    ])

    # 9. Simulated Reward Activity Log (strictly labeled simulated)
    db.add(
        RewardActivityLog(
            user_id=student.id,
            activity_name="[Simulated Demo] Completed QPA Foundation Check #1",
            category="academic",
            status="simulated_demo",
            coins_note="Coin value pending official institutional policy upload",
            is_simulated=True,
            verified_rule_ref="Pending Admin Verification",
        )
    )

    db.commit()
    seed_videos_if_empty(db)
