import os
import sys

os.environ.setdefault("DATABASE_URL", "postgresql+psycopg2://postgres:test@localhost:6543/postgres")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-reservations-verification")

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
                    id="org-req-1",
                    name="Requester One",
                    type=OrganizationType.FACTORY.value,
                    contact_person="Raj",
                    email="req1@res.test",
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
                    id="org-req-2",
                    name="Requester Two",
                    type=OrganizationType.REPAIR_SHOP.value,
                    contact_person="Vikram",
                    email="req2@res.test",
                    phone="9765033333",
                    password_hash=hash_password("Demo@123"),
                    address="Shed B-11",
                    city="Pune",
                    industrial_area="Pimpri MIDC",
                    lat=18.6186,
                    lng=73.8037,
                    verification_status=VerificationStatus.VERIFIED.value,
                    is_active=True,
                    role=UserRole.ORGANIZATION.value,
                    default_visibility=PartVisibility.PUBLIC.value,
                ),
                Organization(
                    id="org-sup",
                    name="Supplier Dealer",
                    type=OrganizationType.DEALER.value,
                    contact_person="Suresh",
                    email="sup@res.test",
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
                Part(
                    id="part-res-1",
                    organization_id="org-sup",
                    name="Spherical Bearing 22212",
                    part_number="SKF-22212",
                    category="Bearings",
                    brand="SKF",
                    quantity=10,
                    reserved_quantity=0,
                    price=4200.0,
                    availability=PartAvailability.AVAILABLE.value,
                    visibility=PartVisibility.PUBLIC.value,
                ),
            ]
        )
        db.commit()


def run_tests():
    seed_data()
    h_req1 = {"Authorization": f"Bearer {create_access_token('org-req-1', 'ORGANIZATION')}"}
    h_req2 = {"Authorization": f"Bearer {create_access_token('org-req-2', 'ORGANIZATION')}"}
    h_sup = {"Authorization": f"Bearer {create_access_token('org-sup', 'ORGANIZATION')}"}

    def create_req(headers, qty):
        r = client.post(
            "/api/requests",
            headers=headers,
            json={
                "partId": "part-res-1",
                "partName": "Spherical Bearing 22212",
                "partNumber": "SKF-22212",
                "category": "Bearings",
                "quantity": qty,
                "urgency": "HIGH",
                "requiredDate": "2026-12-25",
                "description": "Line 1 maintenance",
            },
        )
        assert r.status_code == 201, r.text
        return r.json()

    def get_part():
        r = client.get("/api/inventory/part-res-1", headers=h_sup)
        assert r.status_code == 200, r.text
        return r.json()

    # 1. Creating a request does not reserve stock
    req_a = create_req(h_req1, 6)
    req_b = create_req(h_req2, 6)
    p = get_part()
    assert p["quantity"] == 10 and p["reservedQuantity"] == 0 and p["availableQuantity"] == 10
    print("1. Creating a request does not reserve stock: PASS")

    # 2. Accepting a request does not reserve stock
    assert client.patch(f"/api/requests/{req_a['id']}/status", headers=h_sup, json={"status": "ACCEPTED"}).status_code == 200
    assert client.patch(f"/api/requests/{req_b['id']}/status", headers=h_sup, json={"status": "ACCEPTED"}).status_code == 200
    p = get_part()
    assert p["quantity"] == 10 and p["reservedQuantity"] == 0 and p["availableQuantity"] == 10
    print("2. Accepting a request does not reserve stock: PASS")

    # 3 & 4. Reserving req_a (6 units) increases reservedQuantity and decreases availableQuantity
    r_res_a = client.patch(f"/api/requests/{req_a['id']}/status", headers=h_sup, json={"status": "RESERVED"})
    assert r_res_a.status_code == 200, r_res_a.text
    p = get_part()
    assert p["quantity"] == 10 and p["reservedQuantity"] == 6 and p["availableQuantity"] == 4
    assert p["availability"] == "LOW_STOCK"
    print("3 & 4. Reserving increases reservedQuantity & decreases availableQuantity: PASS")

    # 5, 6, 7. Competing req_b (6 units) fails due to insufficient available stock (4 left)
    before_notifs = len(client.get("/api/notifications", headers=h_req2).json()["items"])
    r_res_b = client.patch(f"/api/requests/{req_b['id']}/status", headers=h_sup, json={"status": "RESERVED"})
    assert r_res_b.status_code == 409, r_res_b.text
    req_b_after = client.get(f"/api/requests/{req_b['id']}", headers=h_req2).json()
    assert req_b_after["status"] == "ACCEPTED"
    assert len(req_b_after["history"]) == 2  # PENDING + ACCEPTED only
    after_notifs = len(client.get("/api/notifications", headers=h_req2).json()["items"])
    assert after_notifs == before_notifs
    print("5, 6, 7. Insufficient stock prevents reservation with no status/history/notif change: PASS")

    # 13. Duplicate reservation cannot reserve stock twice
    assert client.patch(f"/api/requests/{req_a['id']}/status", headers=h_sup, json={"status": "RESERVED"}).status_code == 409
    assert get_part()["reservedQuantity"] == 6
    print("13. Duplicate reservation prevented (409): PASS")

    # 15. Inventory update cannot reduce quantity below reserved stock (6)
    assert client.put("/api/inventory/part-res-1", headers=h_sup, json={"quantity": 4}).status_code == 422
    r_inc = client.put("/api/inventory/part-res-1", headers=h_sup, json={"quantity": 12})
    assert r_inc.status_code == 200 and r_inc.json()["availableQuantity"] == 6 and r_inc.json()["reservedQuantity"] == 6
    # Restore to 10
    assert client.put("/api/inventory/part-res-1", headers=h_sup, json={"quantity": 10}).status_code == 200
    print("15. Inventory update enforces quantity >= reservedQuantity & preserves reservation: PASS")

    # 16. Deleting a part with an active reservation is prevented (409)
    assert client.delete("/api/inventory/part-res-1", headers=h_sup).status_code == 409
    print("16. Deleting a part with active reservation blocked (409): PASS")

    # 8. Cancelling a RESERVED request releases stock
    assert client.patch(f"/api/requests/{req_a['id']}/status", headers=h_req1, json={"status": "CANCELLED"}).status_code == 200
    p = get_part()
    assert p["quantity"] == 10 and p["reservedQuantity"] == 0 and p["availableQuantity"] == 10
    assert p["availability"] == "AVAILABLE"
    print("8. Cancelling RESERVED request releases stock: PASS")

    # 9. Cancelling an ACCEPTED request (req_b) does not modify stock
    assert client.patch(f"/api/requests/{req_b['id']}/status", headers=h_req2, json={"status": "CANCELLED"}).status_code == 200
    p = get_part()
    assert p["quantity"] == 10 and p["reservedQuantity"] == 0 and p["availableQuantity"] == 10
    print("9. Cancelling ACCEPTED request does not modify stock: PASS")

    # 10. Rejecting a request does not modify stock
    req_c = create_req(h_req1, 3)
    assert client.patch(f"/api/requests/{req_c['id']}/status", headers=h_sup, json={"status": "REJECTED"}).status_code == 200
    p = get_part()
    assert p["quantity"] == 10 and p["reservedQuantity"] == 0 and p["availableQuantity"] == 10
    print("10. Rejecting a request does not modify stock: PASS")

    # 11, 12, 14. Fulfillment permanently deducts physical stock, does not release back, cannot fulfill twice
    req_d = create_req(h_req1, 4)
    assert client.patch(f"/api/requests/{req_d['id']}/status", headers=h_sup, json={"status": "ACCEPTED"}).status_code == 200
    assert client.patch(f"/api/requests/{req_d['id']}/status", headers=h_sup, json={"status": "RESERVED"}).status_code == 200
    assert get_part()["reservedQuantity"] == 4 and get_part()["availableQuantity"] == 6
    assert client.patch(f"/api/requests/{req_d['id']}/status", headers=h_sup, json={"status": "IN_PROGRESS"}).status_code == 200
    assert client.patch(f"/api/requests/{req_d['id']}/status", headers=h_sup, json={"status": "FULFILLED"}).status_code == 200
    p = get_part()
    assert p["quantity"] == 6 and p["reservedQuantity"] == 0 and p["availableQuantity"] == 6
    assert client.patch(f"/api/requests/{req_d['id']}/status", headers=h_sup, json={"status": "FULFILLED"}).status_code == 409
    assert get_part()["quantity"] == 6
    print("11, 12, 14. Fulfillment permanently deducts physical stock & cannot run twice: PASS")


if __name__ == "__main__":
    run_tests()
