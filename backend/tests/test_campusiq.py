import sys
from pathlib import Path
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient
from app.config import load_secret_key
from app.main import app


class CampusIQBackendTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client_cm = TestClient(app)
        cls.client = cls.client_cm.__enter__()

        s_login = cls.client.post(
            "/api/auth/demo-login",
            json={"role": "student"},
        )
        assert s_login.status_code == 200, s_login.text
        cls.student_headers = {"Authorization": f"Bearer {s_login.json()['access_token']}"}

        a_login = cls.client.post(
            "/api/auth/demo-login",
            json={"role": "admin"},
        )
        assert a_login.status_code == 200, a_login.text
        cls.admin_headers = {"Authorization": f"Bearer {a_login.json()['access_token']}"}

    def test_production_requires_explicit_secret_key(self):
        with self.assertRaises(RuntimeError):
            load_secret_key("production", "")
        with self.assertRaises(RuntimeError):
            load_secret_key("production", "replace-with-long-random-secret")
        key = load_secret_key("production", "a" * 32)
        self.assertEqual(len(key), 32)

    @classmethod
    def tearDownClass(cls):
        cls.client_cm.__exit__(None, None, None)

    def test_rbac_blocks_student_from_admin(self):
        res = self.client.get("/api/admin/overview", headers=self.student_headers)
        self.assertEqual(res.status_code, 403)
        ok = self.client.get("/api/admin/overview", headers=self.admin_headers)
        self.assertEqual(ok.status_code, 200)

    def test_cat_and_mat_are_independent(self):
        cat_mod = self.client.get("/api/modules/cat", headers=self.student_headers).json()
        mat_mod = self.client.get("/api/modules/mat", headers=self.student_headers).json()
        self.assertEqual(cat_mod["module_key"], "cat")
        self.assertEqual(mat_mod["module_key"], "mat")
        self.assertNotEqual(cat_mod["configs"][0]["title"], mat_mod["configs"][0]["title"])

        cat_qs = self.client.get("/api/assessments/questions?track=cat", headers=self.student_headers).json()
        mat_qs = self.client.get("/api/assessments/questions?track=mat", headers=self.student_headers).json()
        cat_prompts = {q["prompt"] for q in cat_qs}
        mat_prompts = {q["prompt"] for q in mat_qs}
        self.assertTrue(len(cat_prompts) >= 1)
        self.assertTrue(len(mat_prompts) >= 1)
        self.assertEqual(cat_prompts.intersection(mat_prompts), set())

    def test_verification_guardrails_on_coins_and_growth_card(self):
        coins = self.client.get("/api/modules/coins", headers=self.student_headers).json()
        self.assertEqual(coins["configs"][0]["verification_status"], "needs_verification")
        growth = self.client.get("/api/modules/growth_card", headers=self.student_headers).json()
        keys = {c["item_key"]: c["verification_status"] for c in growth["configs"]}
        self.assertEqual(keys["spr"], "needs_verification")
        self.assertEqual(keys["crr"], "needs_verification")
        self.assertEqual(keys["crs"], "needs_verification")

    def test_ai_capabilities_and_rag_citations(self):
        chat = self.client.post(
            "/api/ai/chat",
            headers=self.student_headers,
            json={"message": "How do I participate in hackathons?", "context_module": "hackathon"},
        )
        self.assertEqual(chat.status_code, 200)
        body = chat.json()
        self.assertTrue(len(body["content"]) > 30)
        self.assertTrue(any("Hackathon" in c["title"] for c in body["citations"]))

        ideas = self.client.post(
            "/api/ai/hackathon-ideas",
            headers=self.student_headers,
            json={"theme": "Campus Accessibility", "team_size": 3, "skill_focus": "React + FastAPI"},
        )
        self.assertEqual(ideas.status_code, 200)
        self.assertEqual(len(ideas.json()["ideas"]), 3)

        doubt = self.client.post(
            "/api/ai/doubt-solver",
            headers=self.student_headers,
            json={"topic": "SQL", "doubt": "Difference between WHERE and HAVING"},
        )
        self.assertEqual(doubt.status_code, 200)
        self.assertIn("explanation", doubt.json())

        summary = self.client.post(
            "/api/ai/summarize",
            headers=self.student_headers,
            json={
                "title": "Test Circular",
                "content": "Students must submit project milestones by Friday. Verified teams attend demo day on Monday.",
            },
        )
        self.assertEqual(summary.status_code, 200)
        self.assertIn("summary", summary.json())

    def test_practice_mock_and_study_plan_persistence(self):
        qs = self.client.get("/api/assessments/questions?track=qpa", headers=self.student_headers).json()
        att = self.client.post(
            "/api/assessments/attempt",
            headers=self.student_headers,
            json={"question_id": qs[0]["id"], "submitted_answer": qs[0]["options"][0], "time_spent_sec": 20},
        )
        self.assertEqual(att.status_code, 200)
        self.assertIn("is_correct", att.json())

        plan = self.client.post(
            "/api/ai/study-plan-generate",
            headers=self.student_headers,
            json={"track": "mat", "days": 2},
        )
        self.assertEqual(plan.status_code, 200)
        self.assertEqual(len(plan.json()["created"]), 2)

    def test_all_eight_modules_have_independent_videos_and_categories(self):
        expected_modules = [
            "qpa",
            "growth_card",
            "hackathon",
            "coe_growth",
            "coins",
            "mentor",
            "cat",
            "mat",
        ]
        seen_titles_by_mod = {}
        for mod in expected_modules:
            resp = self.client.get(f"/api/videos/module/{mod}", headers=self.student_headers)
            self.assertEqual(resp.status_code, 200, f"Failed for {mod}: {resp.text}")
            data = resp.json()
            self.assertEqual(data["module_id"], mod)
            self.assertTrue(len(data["videos"]) >= 5, f"Too few videos in {mod}")
            self.assertTrue(len(data["categories"]) >= 5, f"Too few categories in {mod}")
            lesson_types = {v["lesson_type"] for v in data["videos"]}
            self.assertIn("explanation", lesson_types)
            self.assertIn("preparation", lesson_types)
            seen_titles_by_mod[mod] = {v["title"] for v in data["videos"]}

        # CAT and MAT must remain strictly independent
        self.assertEqual(seen_titles_by_mod["cat"].intersection(seen_titles_by_mod["mat"]), set())

    def test_video_progress_tracking_and_admin_crud(self):
        qpa_videos = self.client.get("/api/videos/module/qpa", headers=self.student_headers).json()["videos"]
        target_id = qpa_videos[0]["id"]

        # Mark complete as student
        prog = self.client.post(
            f"/api/videos/{target_id}/progress",
            headers=self.student_headers,
            json={"completed": True, "watched": True},
        )
        self.assertEqual(prog.status_code, 200)
        body = prog.json()
        self.assertTrue(body["video"]["completed"])
        self.assertGreaterEqual(body["module_progress"]["completed_videos"], 1)

        # Verify summary endpoint reflects progress
        summary = self.client.get("/api/videos/progress/summary", headers=self.student_headers)
        self.assertEqual(summary.status_code, 200)
        self.assertGreaterEqual(summary.json()["completed_videos"], 1)

        # Student cannot create or delete admin videos
        denied = self.client.post(
            "/api/admin/videos",
            headers=self.student_headers,
            json={
                "module_id": "qpa",
                "lesson_type": "preparation",
                "category": "Study planning and time management",
                "title": "Unauthorized Video",
                "description": "Should fail",
                "youtube_url": "",
                "difficulty": "Beginner",
            },
        )
        self.assertEqual(denied.status_code, 403)

        # Admin can create, update (including blank URL placeholder), and delete a video
        created = self.client.post(
            "/api/admin/videos",
            headers=self.admin_headers,
            json={
                "module_id": "cat",
                "lesson_type": "preparation",
                "category": "Quantitative Aptitude",
                "title": "Admin Added CAT Quant Session",
                "description": "Added via Admin Console",
                "youtube_url": "https://www.youtube.com/watch?v=nnHgylAuqxI",
                "difficulty": "Intermediate",
                "duration": "18:40",
            },
        )
        self.assertEqual(created.status_code, 200)
        vid_id = created.json()["id"]
        self.assertEqual(created.json()["youtube_video_id"], "nnHgylAuqxI")
        self.assertEqual(created.json()["embed_url"], "https://www.youtube.com/embed/nnHgylAuqxI?rel=0")

        updated = self.client.put(
            f"/api/admin/videos/{vid_id}",
            headers=self.admin_headers,
            json={
                "module_id": "cat",
                "lesson_type": "explanation",
                "category": "Quantitative Aptitude",
                "title": "Admin Updated CAT Quant Placeholder",
                "description": "Pending new recording",
                "youtube_url": "",
                "difficulty": "Advanced",
            },
        )
        self.assertEqual(updated.status_code, 200)
        self.assertIsNone(updated.json()["youtube_video_id"])
        self.assertIsNone(updated.json()["embed_url"])

        deleted = self.client.delete(f"/api/admin/videos/{vid_id}", headers=self.admin_headers)
        self.assertEqual(deleted.status_code, 200)


if __name__ == "__main__":
    unittest.main()
