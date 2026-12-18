import os
import sys

os.environ.setdefault("DATABASE_URL", "postgresql+psycopg2://postgres:test@localhost:6543/postgres")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-cors-verification")

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import app


client = TestClient(app)


def test_default_cors_origins_include_local_and_vercel():
    settings = Settings(
        _env_file=None,
        DATABASE_URL="postgresql+psycopg2://postgres:test@localhost:6543/postgres",
        JWT_SECRET_KEY="test-secret-key",
    )
    origins = settings.cors_origins_list
    assert "http://localhost:5173" in origins
    assert "http://127.0.0.1:5173" in origins
    assert "https://sparelink-frontend-rosy.vercel.app" in origins
    assert "*" not in origins


def test_app_settings_cors_origins_include_local_and_vercel():
    origins = get_settings().cors_origins_list
    assert "http://localhost:5173" in origins
    assert "https://sparelink-frontend-rosy.vercel.app" in origins
    assert "*" not in origins


def test_cors_preflight_allows_configured_origins():
    for origin in ("http://localhost:5173", "https://sparelink-frontend-rosy.vercel.app"):
        response = client.options(
            "/api/health",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Authorization, Content-Type",
            },
        )
        assert response.status_code == 200
        assert response.headers.get("access-control-allow-origin") == origin
        assert response.headers.get("access-control-allow-credentials") == "true"
        allowed_headers = response.headers.get("access-control-allow-headers", "").lower()
        assert "authorization" in allowed_headers
        assert "content-type" in allowed_headers


def test_cors_preflight_rejects_unlisted_origin():
    response = client.options(
        "/api/health",
        headers={
            "Origin": "https://unlisted.example.com",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert "access-control-allow-origin" not in response.headers


def run_tests():
    test_default_cors_origins_include_local_and_vercel()
    print("1. Default CORS_ORIGINS includes local and Vercel origins without wildcard: PASS")
    test_app_settings_cors_origins_include_local_and_vercel()
    print("2. Active app settings CORS_ORIGINS includes local and Vercel origins: PASS")
    test_cors_preflight_allows_configured_origins()
    print("3. Preflight OPTIONS allows local and Vercel origins with credentials and headers: PASS")
    test_cors_preflight_rejects_unlisted_origin()
    print("4. Preflight OPTIONS rejects unlisted origin: PASS")


if __name__ == "__main__":
    run_tests()
