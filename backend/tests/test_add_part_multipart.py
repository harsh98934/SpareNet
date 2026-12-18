import os
import sys

os.environ.setdefault("DATABASE_URL", "postgresql+psycopg2://postgres:test@localhost:6543/postgres")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-add-part-multipart")

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import create_access_token, hash_password
from app.db.session import Base, get_db
from app.main import app
from app.models.organization import Organization
from app.utils.enums import OrganizationType, PartVisibility, UserRole, VerificationStatus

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


def seed_data():
    with TestingSessionLocal() as db:
        db.add(
            Organization(
                id="org-part-1",
                name="Part Owner Org",
                type=OrganizationType.DEALER.value,
                contact_person="Raj",
                email="part@test.com",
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


def run_tests():
    seed_data()
    token = create_access_token("org-part-1", "ORGANIZATION")
    h_auth = {"Authorization": f"Bearer {token}"}

    # 1. Reproduce HTTP 400 when Content-Type: multipart/form-data lacks a boundary
    res_bad = client.post(
        "/api/inventory",
        headers={**h_auth, "Content-Type": "multipart/form-data"},
        content=b"name=Bearing",
    )
    assert res_bad.status_code == 400, f"Expected 400 without boundary, got {res_bad.status_code}"
    print("1. Multipart request without boundary reproduces HTTP 400: PASS")

    # 2. Proper multipart/form-data without image file succeeds (201)
    res_ok = client.post(
        "/api/inventory",
        headers=h_auth,
        data={
            "name": "Deep Groove Bearing 6205",
            "partNumber": "SKF-6205",
            "category": "Bearings",
            "brand": "SKF",
            "model": "6205-2RS",
            "specifications": "25x52x15mm",
            "quantity": "12",
            "price": "450",
            "visibility": "PUBLIC",
            "description": "Sealed bearing",
            "imageUrl": "",
        },
    )
    assert res_ok.status_code == 201, res_ok.text
    assert res_ok.json()["name"] == "Deep Groove Bearing 6205"
    print("2. Multipart POST /api/inventory without image file succeeds (201): PASS")

    # 3. Proper multipart/form-data with PNG imageFile succeeds (201)
    png_bytes = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
    res_img = client.post(
        "/api/inventory",
        headers=h_auth,
        data={
            "name": "Radial Oil Seal",
            "partNumber": "OS-40",
            "category": "Mechanical Components",
            "brand": "SKF",
            "quantity": "5",
            "price": "320",
            "visibility": "PUBLIC",
        },
        files={"imageFile": ("seal.png", png_bytes, "image/png")},
    )
    assert res_img.status_code == 201, res_img.text
    assert "/uploads/" in res_img.json()["imageUrl"]
    print("3. Multipart POST /api/inventory with PNG imageFile succeeds (201): PASS")


if __name__ == "__main__":
    run_tests()
