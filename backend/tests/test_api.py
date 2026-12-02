import os
import sys
import tempfile
import unittest
from pathlib import Path

# Ensure isolated test DB & upload directory before importing app
_TMP_DIR = tempfile.mkdtemp(prefix="projectflow_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{Path(_TMP_DIR) / 'test.db'}"
os.environ["UPLOAD_DIR"] = str(Path(_TMP_DIR) / "uploads")
os.environ["SEED_ON_STARTUP"] = "true"

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402


class ProjectFlowAPITestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._ctx = TestClient(app)
        cls.client = cls._ctx.__enter__()

    @classmethod
    def tearDownClass(cls):
        cls._ctx.__exit__(None, None, None)

    def _login_admin(self) -> str:
        res = self.client.post(
            "/api/v1/auth/login",
            json={"email": "admin@projectflow.ai", "password": "ProjectFlow123!"},
        )
        self.assertEqual(res.status_code, 200, res.text)
        return res.json()["access_token"]

    def test_health_and_seeded_auth_flow(self):
        health = self.client.get("/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.json()["status"], "healthy")

        token = self._login_admin()
        me = self.client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["role"], "admin")

    def test_register_profile_and_forgot_password(self):
        reg = self.client.post(
            "/api/v1/auth/register",
            json={
                "email": "jordan@projectflow.ai",
                "password": "Password123!",
                "full_name": "Jordan Lee",
                "job_title": "QA Lead",
                "department": "Quality",
            },
        )
        self.assertEqual(reg.status_code, 201, reg.text)
        token = reg.json()["access_token"]

        patch_res = self.client.patch(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"},
            json={"theme_preference": "light", "bio": "Quality automation specialist"},
        )
        self.assertEqual(patch_res.status_code, 200)
        self.assertEqual(patch_res.json()["theme_preference"], "light")

        forgot = self.client.post(
            "/api/v1/auth/forgot-password",
            json={"email": "jordan@projectflow.ai"},
        )
        self.assertEqual(forgot.status_code, 200)
        self.assertTrue(forgot.json()["account_located"])

    def test_end_to_end_workspace_workflows(self):
        token = self._login_admin()
        headers = {"Authorization": f"Bearer {token}"}

        # 1. Dashboard overview
        dash = self.client.get("/api/v1/dashboard/overview", headers=headers)
        self.assertEqual(dash.status_code, 200)
        self.assertGreaterEqual(dash.json()["metrics"]["active_projects"], 2)

        # 2. Create project
        proj_res = self.client.post(
            "/api/v1/projects",
            headers=headers,
            json={
                "name": "Telemetry Pipeline",
                "description": "Real-time metrics pipeline",
                "status": "active",
                "priority": "high",
            },
        )
        self.assertEqual(proj_res.status_code, 201, proj_res.text)
        project_id = proj_res.json()["id"]

        # 3. Create task + subtask + move + comment with @maya mention
        task_res = self.client.post(
            "/api/v1/tasks",
            headers=headers,
            json={
                "project_id": project_id,
                "title": "Build ingestion worker",
                "status": "todo",
                "priority": "urgent",
                "estimated_hours": 5,
            },
        )
        self.assertEqual(task_res.status_code, 201, task_res.text)
        task_id = task_res.json()["id"]

        sub_res = self.client.post(
            "/api/v1/tasks",
            headers=headers,
            json={
                "project_id": project_id,
                "parent_task_id": task_id,
                "title": "Add retry backoff",
                "status": "todo",
                "priority": "medium",
            },
        )
        self.assertEqual(sub_res.status_code, 201, sub_res.text)

        move_res = self.client.post(
            f"/api/v1/tasks/{task_id}/move",
            headers=headers,
            json={"status": "done", "position": 0},
        )
        self.assertEqual(move_res.status_code, 200)
        self.assertEqual(move_res.json()["status"], "done")

        comment_res = self.client.post(
            f"/api/v1/tasks/{task_id}/comments",
            headers=headers,
            json={"content": "Great work @maya on verifying the schema!"},
        )
        self.assertEqual(comment_res.status_code, 201)

        # 4. AI Assistant workflows
        for endpoint, body in [
            (
                "/api/v1/ai/project-plan",
                {"project_name": "Telemetry Pipeline", "goal": "Ship v1 metrics", "timeline_weeks": 4, "team_size": 3, "project_id": project_id},
            ),
            (
                "/api/v1/ai/task-breakdown",
                {"objective": "Build ingestion worker", "project_id": project_id},
            ),
            (
                "/api/v1/ai/summarize-notes",
                {"notes": "Team agreed to ship telemetry worker by Friday. Liam will verify database indexes.", "project_id": project_id},
            ),
            (
                "/api/v1/ai/productivity-insights",
                {"project_id": project_id},
            ),
            (
                "/api/v1/ai/project-report",
                {"project_id": project_id, "audience": "executive"},
            ),
        ]:
            ai_res = self.client.post(endpoint, headers=headers, json=body)
            self.assertEqual(ai_res.status_code, 200, f"{endpoint}: {ai_res.text}")
            self.assertTrue(len(ai_res.json()["content"]) > 20)

        # 5. Document upload, search, download, delete
        upload_res = self.client.post(
            "/api/v1/documents/upload",
            headers=headers,
            data={"project_id": project_id, "folder": "Architecture", "title": "Telemetry Spec"},
            files={"file": ("telemetry_spec.md", b"# Telemetry Spec\nAll good.", "text/markdown")},
        )
        self.assertEqual(upload_res.status_code, 201, upload_res.text)
        doc_id = upload_res.json()["id"]

        dl_res = self.client.get(f"/api/v1/documents/{doc_id}/download", headers=headers)
        self.assertEqual(dl_res.status_code, 200)
        self.assertIn(b"Telemetry Spec", dl_res.content)

        # 6. Global Search
        search_res = self.client.get("/api/v1/search?q=Telemetry&scope=all", headers=headers)
        self.assertEqual(search_res.status_code, 200)
        self.assertGreaterEqual(search_res.json()["total_results"], 2)

        # 7. Team collaboration & notifications
        disc_res = self.client.post(
            "/api/v1/team/discussions",
            headers=headers,
            json={"project_id": project_id, "title": "Release sign-off", "body": "Ready for QA @liam"},
        )
        self.assertEqual(disc_res.status_code, 201)

        notif_res = self.client.get("/api/v1/notifications", headers=headers)
        self.assertEqual(notif_res.status_code, 200)
        self.assertIn("notifications", notif_res.json())

        # 8. Admin panel overview & settings
        admin_res = self.client.get("/api/v1/admin/overview", headers=headers)
        self.assertEqual(admin_res.status_code, 200)
        self.assertGreaterEqual(admin_res.json()["total_users"], 4)

        settings_res = self.client.patch(
            "/api/v1/admin/settings",
            headers=headers,
            json={"settings": {"workspace_name": "Project Flow Enterprise QA"}},
        )
        self.assertEqual(settings_res.status_code, 200)
        self.assertEqual(settings_res.json()["workspace_name"]["value"], "Project Flow Enterprise QA")

        # Cleanup uploaded doc
        del_doc = self.client.delete(f"/api/v1/documents/{doc_id}", headers=headers)
        self.assertEqual(del_doc.status_code, 204)


if __name__ == "__main__":
    unittest.main()
