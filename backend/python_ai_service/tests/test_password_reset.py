import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

import httpx
from fastapi.testclient import TestClient

SERVICE_ROOT = Path(__file__).resolve().parent.parent
if str(SERVICE_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVICE_ROOT))

from app.main import app  # noqa: E402
from app import repository  # noqa: E402


class PasswordResetFlowTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_forgot_password_success_proxies_to_spring_and_saves_to_mongo(self):
        spring_resp = httpx.Response(
            200,
            json={"message": "Password reset email sent. Valid for 2 minutes."},
        )
        mock_post = AsyncMock(return_value=spring_resp)

        mock_resets_col = MagicMock()
        mock_resets_col.insert_one.return_value = MagicMock(inserted_id="mongo-forgot-001")
        mock_users_col = MagicMock()

        with (
            patch("app.service.auth_service.httpx.AsyncClient.post", mock_post),
            patch.object(repository, "password_resets_collection", mock_resets_col),
            patch.object(repository, "users_collection", mock_users_col),
        ):
            res = self.client.post(
                "/api/v1/auth/forgot-password",
                json={"email": "  student@edunexis.gov  "},
            )

        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["message"], "Password reset email sent. Valid for 2 minutes.")
        self.assertEqual(body["email"], "student@edunexis.gov")
        self.assertEqual(body["mongo_id"], "mongo-forgot-001")

        # Verify Spring Boot endpoint & payload
        mock_post.assert_awaited_once()
        call_args = mock_post.await_args
        self.assertTrue(call_args.args[0].endswith("/auth/forgot-password"))
        self.assertEqual(call_args.kwargs["json"], {"email": "student@edunexis.gov"})

        # Verify MongoDB persistence
        mock_resets_col.insert_one.assert_called_once()
        inserted_doc = mock_resets_col.insert_one.call_args.args[0]
        self.assertEqual(inserted_doc["event"], "forgot_password_requested")
        self.assertEqual(inserted_doc["email"], "student@edunexis.gov")
        self.assertEqual(inserted_doc["status"], "email_sent")
        mock_users_col.update_one.assert_called_once()

    def test_forgot_password_propagates_spring_404(self):
        spring_resp = httpx.Response(
            404,
            json={"message": "User not found with email: missing@edunexis.gov"},
        )
        mock_post = AsyncMock(return_value=spring_resp)

        with patch("app.service.auth_service.httpx.AsyncClient.post", mock_post):
            res = self.client.post(
                "/api/v1/auth/forgot-password",
                json={"email": "missing@edunexis.gov"},
            )

        self.assertEqual(res.status_code, 404)
        self.assertIn("User not found", res.json()["detail"])

    def test_forgot_password_returns_503_when_spring_unreachable(self):
        mock_post = AsyncMock(side_effect=httpx.ConnectError("Connection refused"))

        with patch("app.service.auth_service.httpx.AsyncClient.post", mock_post):
            res = self.client.post(
                "/api/v1/auth/forgot-password",
                json={"email": "student@edunexis.gov"},
            )

        self.assertEqual(res.status_code, 503)
        self.assertIn("Spring Boot Auth Service unreachable", res.json()["detail"])

    def test_reset_password_success_proxies_to_spring_and_saves_hashed_audit_in_mongo(self):
        spring_resp = httpx.Response(
            200,
            json={"message": "Password has been reset successfully."},
        )
        mock_post = AsyncMock(return_value=spring_resp)

        mock_resets_col = MagicMock()
        mock_resets_col.insert_one.return_value = MagicMock(inserted_id="mongo-reset-002")

        with (
            patch("app.service.auth_service.httpx.AsyncClient.post", mock_post),
            patch.object(repository, "password_resets_collection", mock_resets_col),
        ):
            res = self.client.post(
                "/api/v1/auth/reset-password",
                json={
                    "token": "  550e8400-e29b-41d4-a716-446655440000  ",
                    "newPassword": "SecurePassword@123",
                },
            )

        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["message"], "Password has been reset successfully.")
        self.assertEqual(body["mongo_id"], "mongo-reset-002")

        # Verify Spring Boot endpoint & payload
        call_args = mock_post.await_args
        self.assertTrue(call_args.args[0].endswith("/auth/reset-password"))
        self.assertEqual(
            call_args.kwargs["json"],
            {
                "token": "550e8400-e29b-41d4-a716-446655440000",
                "newPassword": "SecurePassword@123",
            },
        )

        # Verify MongoDB audit doc never stores plaintext password or raw token
        inserted_doc = mock_resets_col.insert_one.call_args.args[0]
        self.assertEqual(inserted_doc["event"], "password_reset_completed")
        self.assertEqual(inserted_doc["status"], "completed")
        self.assertEqual(inserted_doc["token_preview"], "550e8400...")
        self.assertNotIn("newPassword", inserted_doc)
        self.assertNotIn("SecurePassword@123", json.dumps(inserted_doc))

    def test_reset_password_rejects_short_password_at_schema_validation(self):
        res = self.client.post(
            "/api/v1/auth/reset-password",
            json={"token": "some-token", "newPassword": "123"},
        )
        self.assertEqual(res.status_code, 422)

    def test_reset_password_handles_spring_invalid_token_error(self):
        spring_resp = httpx.Response(
            500,
            json={"message": "An unexpected internal error occurred"},
        )
        mock_post = AsyncMock(return_value=spring_resp)

        with patch("app.service.auth_service.httpx.AsyncClient.post", mock_post):
            res = self.client.post(
                "/api/v1/auth/reset-password",
                json={"token": "bad-token", "newPassword": "ValidPassword1"},
            )

        self.assertEqual(res.status_code, 500)
        self.assertIn("Invalid, expired, or already-used reset token", res.json()["detail"])

    def test_repository_local_fallback_when_mongo_offline(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp_resets = Path(tmpdir) / "password_resets.json"
            tmp_users = Path(tmpdir) / "users_meta.json"
            tmp_users.write_text(
                json.dumps({"ayush": {"username": "ayush", "email": "ayush@example.com"}}),
                encoding="utf-8",
            )

            failing_col = MagicMock()
            failing_col.insert_one.side_effect = RuntimeError("Mongo offline")

            with (
                patch.object(repository, "password_resets_collection", failing_col),
                patch.object(repository, "PASSWORD_RESETS_PATH", tmp_resets),
                patch.object(repository, "USERS_META_PATH", tmp_users),
            ):
                forgot_id = repository.record_forgot_password_request(
                    "ayush@example.com", "Password reset email sent."
                )
                reset_id = repository.record_password_reset_success(
                    "uuid-token-123456", "Password has been reset successfully."
                )

            self.assertEqual(forgot_id, "local-forgot-1")
            self.assertEqual(reset_id, "local-reset-2")

            saved_events = json.loads(tmp_resets.read_text(encoding="utf-8"))
            self.assertEqual(len(saved_events), 2)
            self.assertEqual(saved_events[0]["event"], "forgot_password_requested")
            self.assertEqual(saved_events[1]["event"], "password_reset_completed")

            saved_users = json.loads(tmp_users.read_text(encoding="utf-8"))
            self.assertIn("last_password_reset_requested_at", saved_users["ayush"])


if __name__ == "__main__":
    unittest.main()
