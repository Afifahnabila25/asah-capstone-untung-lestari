"""Smoke tests for the public API contract.

These tests intentionally do not connect to PostgreSQL. Database CRUD and transaction
integration tests must run separately against a disposable/test database.
"""
import os
import unittest

os.environ.setdefault(
    "DATABASE_URL",
    "postgresql://test:test@127.0.0.1:5432/test_db",
)
os.environ.setdefault(
    "JWT_SECRET",
    "test-only-secret-that-is-long-enough-for-hs256",
)

from fastapi.testclient import TestClient

from app.main import app


class ApiContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_root_uses_success_envelope(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertIs(payload["success"], True)
        self.assertIn("message", payload)
        self.assertIn("data", payload)

    def test_frontend_routes_exist(self):
        paths = set(app.openapi()["paths"])
        expected = {
            "/api/v1/auth/login",
            "/api/v1/auth/logout",
            "/api/v1/auth/me",
            "/api/v1/pengepul",
            "/api/v1/pengepul/{item_id}",
            "/api/v1/pabrik",
            "/api/v1/pabrik/{item_id}",
            "/api/v1/pembelian",
            "/api/v1/pembelian/{item_id}",
            "/api/v1/lot",
            "/api/v1/lot/{item_id}",
            "/api/v1/riwayat/lot/{item_id}",
            "/api/v1/kloter-pengeringan",
            "/api/v1/kloter-pengeringan/{item_id}",
            "/api/v1/kloter-penggilingan",
            "/api/v1/kloter-penggilingan/{item_id}",
            "/api/v1/hasil-produksi",
            "/api/v1/hasil-produksi/{item_id}",
            "/api/v1/stok",
            "/api/v1/stok/mutasi",
            "/api/v1/penjualan",
            "/api/v1/penjualan/{item_id}",
            "/api/v1/biaya-operasional",
            "/api/v1/dashboard",
            "/api/v1/riwayat",
            "/api/v1/dokumen/pembelian/{item_id}/nota",
            "/api/v1/dokumen/penjualan/{item_id}/invoice",
            "/api/v1/dokumen/penjualan/{item_id}/surat-jalan",
            "/api/v1/ai/health",
            "/api/v1/ai/pengepul",
            "/api/v1/ai/prediksi-rendemen",
            "/api/v1/ai/peringkat-pengepul",
            "/api/v1/ai/penjelasan",
        }
        self.assertEqual(expected - paths, set(), "Some FE contract routes are missing")

    def test_protected_route_returns_frontend_error_envelope(self):
        response = self.client.get("/api/v1/pengepul")
        self.assertEqual(response.status_code, 401)
        payload = response.json()
        self.assertIs(payload["success"], False)
        self.assertIn("message", payload)
        self.assertEqual(payload["error"]["code"], "UNAUTHORIZED")
        self.assertIn("details", payload["error"])

    def test_validation_error_uses_frontend_error_envelope(self):
        response = self.client.post("/api/v1/auth/login", json={})
        self.assertEqual(response.status_code, 422)
        payload = response.json()
        self.assertIs(payload["success"], False)
        self.assertEqual(payload["error"]["code"], "VALIDATION_ERROR")
        self.assertIsInstance(payload["error"]["details"], list)


if __name__ == "__main__":
    unittest.main()
