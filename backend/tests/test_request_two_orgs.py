import os
import sys

os.environ.setdefault("DATABASE_URL", "postgresql+psycopg2://postgres:test@localhost:6543/postgres")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-two-orgs-requests")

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
from app.models.part import Part
from app.utils.enums import (
    OrganizationType,
    PartAvailability,
    PartVisibility,
    UserRole,
    VerificationStatus,
)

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
                    id="org-a",
                    name="Organization A",
                    type=OrganizationType.FACTORY.value,
                    contact_person="Alice",
                    email="a@twoorg.test",
                    phone="9822011111",
                    password_hash=hash_password("Demo@123"),
                    address="Plot A",
                    city="Pune",
                    industrial_area="Bhosari MIDC",
                    lat=18.6298,
                    lng=73.8475,
                    verification_status=VerificationStatus.VERIFIED.value,
                    is_active=True,
                    role=UserRole.ORGANIZATION.value,
                    default_visibility=PartVisibility.PUBLIC.value,
                ),
                Organization(
                    id="org-b",
                    name="Organization B",
                    type=OrganizationType.DEALER.value,
                    contact_person="Bob",
                    email="b@twoorg.test",
                    phone="9823022222",
                    password_hash=hash_password("Demo@123"),
                    address="Gate B",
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
                    id="org-c",
                    name="Organization C",
                    type=OrganizationType.REPAIR_SHOP.value,
                    contact_person="Charlie",
                    email="c@twoorg.test",
                    phone="9823033333",
                    password_hash=hash_password("Demo@123"),
                    address="Shop C",
                    city="Pune",
                    industrial_area="Pimpri MIDC",
                    lat=18.6186,
                    lng=73.8037,
                    verification_status=VerificationStatus.VERIFIED.value,
                    is_active=True,
                    role=UserRole.ORGANIZATION.value,
                    default_visibility=PartVisibility.PUBLIC.value,
                ),
                Part(
                    id="part-org-b",
                    organization_id="org-b",
                    name="Servo Motor SM-400",
                    part_number="SM-400",
                    category="Motors",
                    brand="Siemens",
                    quantity=5,
                    reserved_quantity=0,
                    price=15000.0,
                    availability=PartAvailability.AVAILABLE.value,
                    visibility=PartVisibility.PUBLIC.value,
                ),
            ]
        )
        db.commit()


def run_tests():
    seed_data()
    h_a = {"Authorization": f"Bearer {create_access_token('org-a', 'ORGANIZATION')}"}
    h_b = {"Authorization": f"Bearer {create_access_token('org-b', 'ORGANIZATION')}"}
    h_c = {"Authorization": f"Bearer {create_access_token('org-c', 'ORGANIZATION')}"}

    # 1. Org A creates a request for Org B's part
    res_create = client.post(
        "/api/requests",
        headers=h_a,
        json={
            "partId": "part-org-b",
            "partName": "Servo Motor SM-400",
            "partNumber": "SM-400",
            "category": "Motors",
            "quantity": 2,
            "urgency": "CRITICAL",
            "requiredDate": "2026-12-30",
            "description": "Line 2 down",
            "supplierOrgId": "org-b",
        },
    )
    assert res_create.status_code == 201, res_create.text
    created = res_create.json()
    assert created["requesterOrgId"] == "org-a"
    assert created["supplierOrgId"] == "org-b"
    assert created["status"] == "PENDING"

    # 2. Org B sees it in Incoming Requests; Org A sees it in Outgoing Requests
    b_incoming = client.get("/api/requests?tab=incoming&view=active", headers=h_b).json()
    a_outgoing = client.get("/api/requests?tab=outgoing&view=active", headers=h_a).json()
    assert [r["id"] for r in b_incoming] == [created["id"]]
    assert [r["id"] for r in a_outgoing] == [created["id"]]
    print("1. Org B sees request in Incoming Requests; Org A sees it in Outgoing Requests: PASS")

    # 3. Org C cannot see or modify the request
    assert client.get(f"/api/requests/{created['id']}", headers=h_c).status_code == 403
    assert (
        client.patch(
            f"/api/requests/{created['id']}/status",
            headers=h_c,
            json={"status": "ACCEPTED"},
        ).status_code
        == 403
    )
    assert client.get("/api/requests?tab=incoming&view=active", headers=h_c).json() == []
    print("2. Org C cannot view or modify the request (403): PASS")

    # 4. Org A cannot accept its own outgoing request; Org B can advance full lifecycle
    assert (
        client.patch(
            f"/api/requests/{created['id']}/status",
            headers=h_a,
            json={"status": "ACCEPTED"},
        ).status_code
        == 403
    )
    for next_status in ("ACCEPTED", "RESERVED", "IN_PROGRESS", "FULFILLED"):
        r_upd = client.patch(
            f"/api/requests/{created['id']}/status",
            headers=h_b,
            json={"status": next_status},
        )
        assert r_upd.status_code == 200, r_upd.text
        assert r_upd.json()["status"] == next_status
    print("3. Only Org B can advance PENDING -> ACCEPTED -> RESERVED -> IN_PROGRESS -> FULFILLED: PASS")


if __name__ == "__main__":
    run_tests()
