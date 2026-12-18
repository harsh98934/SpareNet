import os
import sys

os.environ.setdefault("DATABASE_URL", "postgresql+psycopg2://postgres:test@localhost:6543/postgres")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-image-url-verification")

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import get_settings
from app.core.security import create_access_token, hash_password
from app.db.session import Base, get_db
from app.main import app
from app.models.organization import Organization
from app.models.part import Part
from app.utils.enums import (
    OrganizationType,
    PartAvailability,
    PartVisibility,
    UserRole,
    VerificationStatus,
)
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


def seed_data():
    with TestingSessionLocal() as db:
        db.add_all(
            [
                Organization(
                    id="org-img-1",
                    name="Image Supplier",
                    type=OrganizationType.DEALER.value,
                    contact_person="Suresh",
                    email="imgsup@test.com",
                    phone="9823022222",
                    password_hash=hash_password("Demo@123"),
                    address="Gate 14",
                    city="Pune",
                    industrial_area="Chakan MIDC",
                    lat=18.7586,
                    lng=73.8619,
                    verification_status=VerificationStatus.VERIFIED.value,
                    is_active=True,
                    role=UserRole.ORGANIZATION.value,
                    default_visibility=PartVisibility.PUBLIC.value,
                ),
                Organization(
                    id="admin-img-1",
                    name="Admin",
                    type=OrganizationType.ADMIN.value,
                    contact_person="Admin",
                    email="imgadmin@test.com",
                    phone="00000000",
                    password_hash=hash_password("Demo@123"),
                    address="HQ",
                    city="Pune",
                    industrial_area="Central",
                    lat=18.53,
                    lng=73.84,
                    verification_status=VerificationStatus.VERIFIED.value,
                    is_active=True,
                    role=UserRole.ADMIN.value,
                    default_visibility=PartVisibility.PUBLIC.value,
                ),
                Part(
                    id="part-empty-img",
                    organization_id="org-img-1",
                    name="Bearing 6205",
                    part_number="SKF-6205",
                    category="Bearings",
                    brand="SKF",
                    quantity=10,
                    price=680.0,
                    availability=PartAvailability.AVAILABLE.value,
                    visibility=PartVisibility.PUBLIC.value,
                    image_url="",
                ),
                Part(
                    id="part-rel-img",
                    organization_id="org-img-1",
                    name="Motor 5 HP",
                    part_number="ABB-5HP",
                    category="Motors",
                    brand="ABB",
                    quantity=5,
                    price=24500.0,
                    availability=PartAvailability.AVAILABLE.value,
                    visibility=PartVisibility.PUBLIC.value,
                    image_url="/uploads/part-abc123.png",
                ),
            ]
        )
        db.commit()


def run_tests():
    # Unit checks for resolve_part_image_url
    svg_empty = resolve_part_image_url("", category="Bearings", name="Bearing 6205")
    svg_null = resolve_part_image_url(None, category="Bearings", name="Bearing 6205")
    assert svg_empty.startswith("data:image/svg+xml;utf8,")
    assert svg_empty == svg_null
    print("1 & 2. Empty and null image_url produce SVG data URI: PASS")

    abs_from_rel = resolve_part_image_url("/uploads/part-1.png", category="Motors", name="Motor")
    assert abs_from_rel == "http://localhost:8080/uploads/part-1.png"

    # Custom PUBLIC_BASE_URL (with trailing slash stripped)
    old_base = os.environ.get("PUBLIC_BASE_URL")
    try:
        os.environ["PUBLIC_BASE_URL"] = "https://api.sparelink.example/"
        get_settings.cache_clear()
        custom_abs = resolve_part_image_url("/uploads/part-1.png", category="Motors", name="Motor")
        assert custom_abs == "https://api.sparelink.example/uploads/part-1.png"
    finally:
        if old_base is None:
            os.environ.pop("PUBLIC_BASE_URL", None)
        else:
            os.environ["PUBLIC_BASE_URL"] = old_base
        get_settings.cache_clear()
    print("3. Relative /uploads/ path resolves using PUBLIC_BASE_URL: PASS")

    ext_url = "https://cdn.example.com/bearing.jpg"
    assert resolve_part_image_url(ext_url, category="Bearings", name="B") == ext_url
    data_uri = "data:image/png;base64,AAAA"
    assert resolve_part_image_url(data_uri, category="Bearings", name="B") == data_uri
    print("4 & 5. Absolute URLs and data URIs preserved unchanged: PASS")

    # API integration checks across discover, part details, inventory, and admin inventory
    seed_data()
    h_org = {"Authorization": f"Bearer {create_access_token('org-img-1', 'ORGANIZATION')}"}
    h_admin = {"Authorization": f"Bearer {create_access_token('admin-img-1', 'ADMIN')}"}

    disc_items = {p["id"]: p for p in client.get("/api/parts/discover", headers=h_org).json()["items"]}
    assert disc_items["part-empty-img"]["imageUrl"].startswith("data:image/svg+xml;utf8,")
    assert disc_items["part-rel-img"]["imageUrl"] == "http://localhost:8080/uploads/part-abc123.png"

    det = client.get("/api/parts/part-empty-img", headers=h_org).json()
    assert det["imageUrl"].startswith("data:image/svg+xml;utf8,")

    inv_items = {p["id"]: p for p in client.get("/api/inventory", headers=h_org).json()["items"]}
    assert inv_items["part-empty-img"]["imageUrl"].startswith("data:image/svg+xml;utf8,")
    assert inv_items["part-rel-img"]["imageUrl"] == "http://localhost:8080/uploads/part-abc123.png"

    admin_items = {p["id"]: p for p in client.get("/api/admin/inventory", headers=h_admin).json()}
    assert admin_items["part-empty-img"]["imageUrl"].startswith("data:image/svg+xml;utf8,")
    assert admin_items["part-rel-img"]["imageUrl"] == "http://localhost:8080/uploads/part-abc123.png"
    print("6. Consistent imageUrl resolution across discover, details, inventory, and admin: PASS")


if __name__ == "__main__":
    run_tests()
