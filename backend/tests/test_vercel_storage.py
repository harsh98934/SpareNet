import os
import sys
import tempfile
import urllib.error
from pathlib import Path

os.environ.setdefault("DATABASE_URL", "postgresql+psycopg2://postgres:test@localhost:6543/postgres")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-vercel-storage")

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import NullPool, StaticPool

from app.core.config import get_settings
from app.core.security import create_access_token, hash_password
from app.db.session import Base, engine_kwargs, get_db
from app.main import app, mount_local_uploads
from app.models.organization import Organization
from app.services import inventory_service
from app.utils.enums import OrganizationType, PartVisibility, UserRole, VerificationStatus
from app.utils.image_url import resolve_part_image_url

engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)


@event.listens_for(engine, "connect")
def _set_sqlite_pragma(dbapi_connection, _connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base.metadata.create_all(bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)

PNG_BYTES = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32


def seed_org():
    with TestingSessionLocal() as db:
        if not db.get(Organization, "org-vercel-1"):
            db.add(
                Organization(
                    id="org-vercel-1",
                    name="Serverless Test Org",
                    type=OrganizationType.DEALER.value,
                    contact_person="Raj",
                    email="vercel@test.com",
                    phone="9822011111",
                    password_hash=hash_password("Demo@123"),
                    address="Plot 1",
                    city="Pune",
                    industrial_area="Bhosari MIDC",
                    lat=18.6298,
                    lng=73.8475,
                    verification_status=VerificationStatus.VERIFIED.value,
                    is_active=True,
                    role=UserRole.ORGANIZATION.value,
                    default_visibility=PartVisibility.PUBLIC.value,
                )
            )
            db.commit()


def _with_env(overrides: dict[str, str | None], fn):
    saved = {k: os.environ.get(k) for k in overrides}
    try:
        for k, v in overrides.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        get_settings.cache_clear()
        return fn()
    finally:
        for k, v in saved.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        get_settings.cache_clear()


def run_tests():
    seed_org()
    token = create_access_token("org-vercel-1", "ORGANIZATION")
    h_auth = {"Authorization": f"Bearer {token}"}

    # 0. Verify NullPool & connect_timeout=10 in session config and 4 MB image limit
    assert engine_kwargs.get("poolclass") is NullPool
    assert engine_kwargs.get("connect_args", {}).get("connect_timeout") == 10
    assert inventory_service.MAX_IMAGE_BYTES == 4 * 1024 * 1024
    print("0. NullPool, connect_timeout=10, and 4 MB MAX_IMAGE_BYTES configured: PASS")

    # 1. Local storage fallback when Supabase Storage is not configured
    with tempfile.TemporaryDirectory() as tmpdir:
        def _test_local():
            res = client.post(
                "/api/inventory",
                headers=h_auth,
                data={
                    "name": "Local Bearing",
                    "partNumber": "LOC-1",
                    "category": "Bearings",
                    "brand": "SKF",
                    "quantity": "3",
                    "price": "100",
                },
                files={"imageFile": ("bearing.png", PNG_BYTES, "image/png")},
            )
            assert res.status_code == 201, res.text
            assert "/uploads/part-" in res.json()["imageUrl"]
            saved_files = list(Path(tmpdir).glob("part-*.png"))
            assert len(saved_files) == 1

        _with_env(
            {
                "VERCEL": None,
                "APP_ENV": "development",
                "SUPABASE_URL": "",
                "SUPABASE_SERVICE_ROLE_KEY": "",
                "UPLOAD_DIR": tmpdir,
            },
            _test_local,
        )
    print("1. Local storage fallback works for development/Render: PASS")

    # 2 & 3. Supabase Storage upload and deletion
    recorded_requests = []
    orig_req = inventory_service._supabase_storage_request

    def mock_supabase_req(method, url, headers, body=None):
        recorded_requests.append((method, url, headers, body))
        return 200, b'{"Key":"part-images/parts/mock.png"}'

    inventory_service._supabase_storage_request = mock_supabase_req
    try:
        def _test_supabase_upload_and_delete():
            res = client.post(
                "/api/inventory",
                headers=h_auth,
                data={
                    "name": "Supabase Bearing",
                    "partNumber": "SUP-1",
                    "category": "Bearings",
                    "brand": "SKF",
                    "quantity": "5",
                    "price": "250",
                },
                files={"imageFile": ("bearing.png", PNG_BYTES, "image/png")},
            )
            assert res.status_code == 201, res.text
            part = res.json()
            assert part["imageUrl"].startswith("https://demo.supabase.co/storage/v1/object/public/part-images/parts/part-")
            assert "super-secret-service-key" not in res.text

            assert len(recorded_requests) == 1
            method, url, headers, body = recorded_requests[0]
            assert method == "POST"
            assert "/storage/v1/object/part-images/parts/part-" in url
            assert headers["Authorization"] == "Bearer super-secret-service-key"
            assert headers["Content-Type"] == "image/png"
            assert body == PNG_BYTES

            # Delete part -> deletes object from Supabase Storage
            del_res = client.delete(f"/api/inventory/{part['id']}", headers=h_auth)
            assert del_res.status_code == 200, del_res.text
            assert len(recorded_requests) == 2
            assert recorded_requests[1][0] == "DELETE"
            assert "/storage/v1/object/part-images/parts/part-" in recorded_requests[1][1]

        _with_env(
            {
                "VERCEL": "1",
                "APP_ENV": "vercel",
                "SUPABASE_URL": "https://demo.supabase.co",
                "SUPABASE_SERVICE_ROLE_KEY": "super-secret-service-key",
                "SUPABASE_STORAGE_BUCKET": "part-images",
            },
            _test_supabase_upload_and_delete,
        )
    finally:
        inventory_service._supabase_storage_request = orig_req
    print("2 & 3. Supabase Storage upload and deletion work without exposing service key: PASS")

    # 4. Missing Storage configuration on Vercel returns 500 (no local disk fallback)
    def _test_missing_storage_on_vercel():
        res = client.post(
            "/api/inventory",
            headers=h_auth,
            data={
                "name": "No Storage Bearing",
                "partNumber": "ERR-1",
                "category": "Bearings",
                "brand": "SKF",
                "quantity": "2",
                "price": "100",
            },
            files={"imageFile": ("bearing.png", PNG_BYTES, "image/png")},
        )
        assert res.status_code == 500, res.text
        assert "serverless" in res.json()["message"].lower()

    _with_env(
        {
            "VERCEL": "1",
            "APP_ENV": "vercel",
            "SUPABASE_URL": "",
            "SUPABASE_SERVICE_ROLE_KEY": "",
        },
        _test_missing_storage_on_vercel,
    )
    print("4. Missing Supabase Storage config on Vercel returns 500 (no local fallback): PASS")

    # 5a. Upload failure returns 502; 5b. DB commit failure triggers Storage cleanup
    def mock_fail_upload(method, url, headers, body=None):
        raise urllib.error.URLError("Storage unreachable")

    inventory_service._supabase_storage_request = mock_fail_upload
    try:
        def _test_upload_failure():
            res = client.post(
                "/api/inventory",
                headers=h_auth,
                data={
                    "name": "Fail Upload Bearing",
                    "partNumber": "FAIL-1",
                    "category": "Bearings",
                    "brand": "SKF",
                    "quantity": "2",
                    "price": "100",
                },
                files={"imageFile": ("bearing.png", PNG_BYTES, "image/png")},
            )
            assert res.status_code == 502, res.text

        _with_env(
            {
                "VERCEL": "1",
                "SUPABASE_URL": "https://demo.supabase.co",
                "SUPABASE_SERVICE_ROLE_KEY": "super-secret-service-key",
            },
            _test_upload_failure,
        )
    finally:
        inventory_service._supabase_storage_request = orig_req

    rollback_calls = []

    def mock_ok_then_delete(method, url, headers, body=None):
        rollback_calls.append((method, url))
        return 200, b"{}"

    inventory_service._supabase_storage_request = mock_ok_then_delete
    try:
        class FailingSession:
            def add(self, _obj):
                pass

            def commit(self):
                raise RuntimeError("Simulated DB commit failure")

            def rollback(self):
                pass

            def refresh(self, _obj):
                pass

        def _test_db_rollback_cleanup():
            from io import BytesIO
            from starlette.datastructures import Headers, UploadFile
            from app.schemas.part import PartCreate

            upload = UploadFile(
                file=BytesIO(PNG_BYTES),
                filename="rollback.png",
                headers=Headers({"content-type": "image/png"}),
            )
            payload = PartCreate(
                name="Rollback Part",
                partNumber="RB-1",
                category="Bearings",
                brand="SKF",
                quantity=1,
                price=10.0,
            )
            with TestingSessionLocal() as db:
                org = db.get(Organization, "org-vercel-1")
            try:
                inventory_service.create_part(FailingSession(), org, payload, image_file=upload)
                assert False, "Expected RuntimeError"
            except RuntimeError:
                pass
            assert [c[0] for c in rollback_calls] == ["POST", "DELETE"]

        _with_env(
            {
                "VERCEL": "1",
                "SUPABASE_URL": "https://demo.supabase.co",
                "SUPABASE_SERVICE_ROLE_KEY": "super-secret-service-key",
            },
            _test_db_rollback_cleanup,
        )
    finally:
        inventory_service._supabase_storage_request = orig_req
    print("5. Storage upload failure (502) and DB rollback cleanup (POST -> DELETE): PASS")

    # 6. Legacy /uploads/ image URL compatibility
    def _test_legacy():
        resolved = resolve_part_image_url("/uploads/legacy-part.png", category="Bearings", name="B")
        assert resolved == "https://sparelink-backend-qqvj.onrender.com/uploads/legacy-part.png"

    _with_env({"PUBLIC_BASE_URL": "https://sparelink-backend-qqvj.onrender.com/"}, _test_legacy)
    print("6. Legacy /uploads/ image URLs remain compatible: PASS")

    # 7. Startup when deployment filesystem is read-only does not crash
    orig_mkdir = Path.mkdir

    def readonly_mkdir(self, *args, **kwargs):
        raise OSError(30, "Read-only file system")

    Path.mkdir = readonly_mkdir
    try:
        dummy_app = FastAPI()
        mounted = mount_local_uploads(dummy_app, "/var/task/uploads")
        assert mounted is False
    finally:
        Path.mkdir = orig_mkdir
    print("7. Startup succeeds gracefully when deployment filesystem is read-only: PASS")


if __name__ == "__main__":
    run_tests()
