import os
import sys

os.environ.setdefault("DATABASE_URL", "postgresql+psycopg2://postgres:test@localhost:6543/postgres")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-request-visibility")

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
                    id="org-vis-req",
                    name="Visibility Requester",
                    type=OrganizationType.FACTORY.value,
                    contact_person="Raj",
                    email="req@vis.test",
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
                ),
                Organization(
                    id="org-vis-sup",
                    name="Visibility Supplier",
                    type=OrganizationType.DEALER.value,
                    contact_person="Suresh",
                    email="sup@vis.test",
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
                    id="org-vis-admin",
                    name="Visibility Admin",
                    type=OrganizationType.ADMIN.value,
                    contact_person="Admin",
                    email="admin@vis.test",
                    phone="0000000000",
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
                    id="part-vis-1",
                    organization_id="org-vis-sup",
                    name="Hydraulic Valve HV-10",
                    part_number="HV-10",
                    category="Valves",
                    brand="Bosch Rexroth",
                    quantity=10,
                    reserved_quantity=0,
                    price=2500.0,
                    availability=PartAvailability.AVAILABLE.value,
                    visibility=PartVisibility.PUBLIC.value,
                ),
            ]
        )
        db.commit()


def create_req(headers, part_name="Hydraulic Valve HV-10"):
    res = client.post(
        "/api/requests",
        headers=headers,
        json={
            "partId": "part-vis-1",
            "partName": part_name,
            "partNumber": "HV-10",
            "category": "Valves",
            "quantity": 1,
            "urgency": "HIGH",
            "requiredDate": "2026-12-30",
            "description": "Urgent valve needed",
        },
    )
    assert res.status_code == 201, res.text
    return res.json()


def run_tests():
    seed_data()
    h_req = {"Authorization": f"Bearer {create_access_token('org-vis-req', 'ORGANIZATION')}"}
    h_sup = {"Authorization": f"Bearer {create_access_token('org-vis-sup', 'ORGANIZATION')}"}
    h_admin = {"Authorization": f"Bearer {create_access_token('org-vis-admin', 'ADMIN')}"}

    req_pending = create_req(h_req, "Valve Pending")
    req_rejected = create_req(h_req, "Valve Rejected")
    req_cancelled = create_req(h_req, "Valve Cancelled")
    req_fulfilled = create_req(h_req, "Valve Fulfilled")

    # Reject one request with response note
    r_rej = client.patch(
        f"/api/requests/{req_rejected['id']}/status",
        headers=h_sup,
        json={"status": "REJECTED", "supplierResponse": "Out of spec for your line."},
    )
    assert r_rej.status_code == 200, r_rej.text
    assert r_rej.json()["status"] == "REJECTED"

    # Rejected request cannot be accepted, reserved, or cancelled afterward
    assert (
        client.patch(
            f"/api/requests/{req_rejected['id']}/status",
            headers=h_sup,
            json={"status": "ACCEPTED"},
        ).status_code
        == 409
    )
    assert (
        client.patch(
            f"/api/requests/{req_rejected['id']}/status",
            headers=h_sup,
            json={"status": "RESERVED"},
        ).status_code
        == 409
    )
    assert (
        client.patch(
            f"/api/requests/{req_rejected['id']}/status",
            headers=h_req,
            json={"status": "CANCELLED"},
        ).status_code
        == 409
    )

    # Cancel one and fulfill one
    assert (
        client.patch(
            f"/api/requests/{req_cancelled['id']}/status",
            headers=h_req,
            json={"status": "CANCELLED"},
        ).status_code
        == 200
    )
    for st in ("ACCEPTED", "RESERVED", "IN_PROGRESS", "FULFILLED"):
        assert (
            client.patch(
                f"/api/requests/{req_fulfilled['id']}/status",
                headers=h_sup,
                json={"status": st},
            ).status_code
            == 200
        )

    # 1. Active incoming & outgoing lists exclude REJECTED, CANCELLED, FULFILLED
    inc_active_ids = {r["id"] for r in client.get("/api/requests?tab=incoming", headers=h_sup).json()}
    out_active_ids = {r["id"] for r in client.get("/api/requests?tab=outgoing", headers=h_req).json()}
    assert inc_active_ids == {req_pending["id"]}
    assert out_active_ids == {req_pending["id"]}
    print("1. Rejected/cancelled/fulfilled excluded from active incoming & outgoing lists: PASS")

    # 2. History lists include REJECTED, CANCELLED, FULFILLED for both supplier & requester
    inc_hist = {r["id"]: r for r in client.get("/api/requests?tab=incoming&view=history", headers=h_sup).json()}
    out_hist = {r["id"]: r for r in client.get("/api/requests?tab=outgoing&view=history", headers=h_req).json()}
    expected_hist = {req_rejected["id"], req_cancelled["id"], req_fulfilled["id"]}
    assert set(inc_hist.keys()) == expected_hist
    assert set(out_hist.keys()) == expected_hist
    assert out_hist[req_rejected["id"]]["status"] == "REJECTED"
    assert out_hist[req_rejected["id"]]["supplierResponse"] == "Out of spec for your line."
    print("2. Rejected requests preserved in history for both supplier and requester: PASS")

    # 3. Requester can still inspect rejected request details directly
    det = client.get(f"/api/requests/{req_rejected['id']}", headers=h_req)
    assert det.status_code == 200
    assert det.json()["status"] == "REJECTED"
    assert len(det.json()["history"]) >= 2
    print("3. Requester can inspect rejected request details and status history: PASS")

    # 4. Admin can inspect all requests and filter by REJECTED
    admin_all = {r["id"] for r in client.get("/api/admin/requests", headers=h_admin).json()}
    admin_rej = {r["id"] for r in client.get("/api/admin/requests?status=REJECTED", headers=h_admin).json()}
    assert req_rejected["id"] in admin_all
    assert admin_rej == {req_rejected["id"]}
    print("4. Admin can inspect and filter rejected requests: PASS")


if __name__ == "__main__":
    run_tests()
