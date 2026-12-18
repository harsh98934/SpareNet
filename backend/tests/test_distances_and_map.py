import math
import os
import sys

os.environ.setdefault("DATABASE_URL", "postgresql+psycopg2://postgres:test@localhost:6543/postgres")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-distance-verification")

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
from app.utils.distance import calculate_distance_km, is_valid_coordinate_pair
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
        db.add_all(
            [
                Organization(
                    id="org-kishangarh",
                    name="Kishangarh Marble & Spares",
                    type=OrganizationType.DEALER.value,
                    contact_person="Mahesh",
                    email="mahesh@kishangarh.test",
                    phone="9822099999",
                    password_hash=hash_password("Demo@123"),
                    address="RIICO Kishangarh",
                    city="Kishangarh",
                    industrial_area="RIICO",
                    lat=26.5744,
                    lng=74.8669,
                    verification_status=VerificationStatus.VERIFIED.value,
                    is_active=True,
                    role=UserRole.ORGANIZATION.value,
                    default_visibility=PartVisibility.PUBLIC.value,
                ),
                Organization(
                    id="org-jaipur",
                    name="Jaipur Industrial Bearings",
                    type=OrganizationType.FACTORY.value,
                    contact_person="Vikram",
                    email="vikram@jaipur.test",
                    phone="9822088888",
                    password_hash=hash_password("Demo@123"),
                    address="Sitapura Industrial Area",
                    city="Jaipur",
                    industrial_area="Sitapura",
                    lat=26.7795,
                    lng=75.8532,
                    verification_status=VerificationStatus.VERIFIED.value,
                    is_active=True,
                    role=UserRole.ORGANIZATION.value,
                    default_visibility=PartVisibility.PUBLIC.value,
                ),
                Organization(
                    id="org-pune",
                    name="Pune Precision Spares",
                    type=OrganizationType.DEALER.value,
                    contact_person="Suresh",
                    email="suresh@pune.test",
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
                    id="org-pune-2",
                    name="Pimpri Hydraulic Works",
                    type=OrganizationType.REPAIR_SHOP.value,
                    contact_person="Anil",
                    email="anil@pune2.test",
                    phone="9823044444",
                    password_hash=hash_password("Demo@123"),
                    address="Sector 7",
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
                    id="org-zero",
                    name="Unset Coords Org",
                    type=OrganizationType.REPAIR_SHOP.value,
                    contact_person="Zero",
                    email="zero@coords.test",
                    phone="9823033333",
                    password_hash=hash_password("Demo@123"),
                    address="Unknown",
                    city="Jaipur",
                    industrial_area="Sitapura",
                    lat=0.0,
                    lng=0.0,
                    verification_status=VerificationStatus.VERIFIED.value,
                    is_active=True,
                    role=UserRole.ORGANIZATION.value,
                    default_visibility=PartVisibility.PUBLIC.value,
                ),
            ]
        )
        db.commit()


def run_tests():
    # 1. Unit checks for coordinate validation & Haversine distance
    ajmer_to_pune = calculate_distance_km(26.4499, 74.6399, 18.7586, 73.8619)
    assert ajmer_to_pune is not None and 850.0 < ajmer_to_pune < 870.0
    assert calculate_distance_km(None, 74.6399, 18.7586, 73.8619) is None
    assert calculate_distance_km(26.4499, None, 18.7586, 73.8619) is None
    assert calculate_distance_km(0.0, 0.0, 18.7586, 73.8619) is None
    assert calculate_distance_km(95.0, 74.0, 18.7586, 73.8619) is None
    assert calculate_distance_km(26.4499, 190.0, 18.7586, 73.8619) is None
    assert calculate_distance_km(math.nan, 74.0, 18.7586, 73.8619) is None
    assert not is_valid_coordinate_pair(0.0, 0.0)
    print("1. Missing/invalid coordinates return None (never 0.0 km) and Ajmer-Pune distance is accurate: PASS")

    seed_data()

    # 2. Register Devesh Gear Manufacturing in Ajmer via POST /api/auth/register
    reg_res = client.post(
        "/api/auth/register",
        json={
            "name": "Devesh Gear Manufacturing",
            "contactPerson": "Devesh",
            "email": "devesh@ajmergear.com",
            "phone": "9822011111",
            "password": "Password123",
            "type": "FACTORY",
            "address": "Plot 12, RIICO Industrial Area",
            "city": "Ajmer",
            "industrialArea": "Makhupura",
            "lat": 26.4499,
            "lng": 74.6399,
        },
    )
    assert reg_res.status_code == 201, reg_res.text
    ajmer_user = reg_res.json()["user"]
    assert ajmer_user["lat"] == 26.4499
    assert ajmer_user["lng"] == 74.6399
    h_ajmer = {"Authorization": f"Bearer {reg_res.json()['token']}"}
    print("2. Registration saves Ajmer coordinates accurately: PASS")

    # 3. Dynamic multi-city discovery & radius expansion (10, 50, 100, 250, 500 km):
    #    - Ajmer at 10 km -> [] (Kishangarh is ~26.5 km)
    #    - Ajmer at 50 km -> [Kishangarh] (excludes self, Jaipur ~131 km, Pune ~860 km, (0,0))
    #    - Ajmer at 100 km -> [Kishangarh]
    #    - Ajmer at 250 km -> [Kishangarh (~26.5 km), Jaipur (~131 km)], sorted nearest-first
    #    - Ajmer at 500 km -> [Kishangarh, Jaipur] (Pune ~860 km still excluded)
    #    - Search & type filters work with radiusKm
    assert client.get("/api/organizations?radiusKm=10", headers=h_ajmer).json() == []

    nearby_50 = client.get("/api/organizations?radiusKm=50", headers=h_ajmer).json()
    assert [o["id"] for o in nearby_50] == ["org-kishangarh"]
    assert 20.0 < nearby_50[0]["distanceKm"] < 35.0

    nearby_100 = client.get("/api/organizations?radiusKm=100", headers=h_ajmer).json()
    assert [o["id"] for o in nearby_100] == ["org-kishangarh"]

    nearby_250 = client.get("/api/organizations?radiusKm=250", headers=h_ajmer).json()
    assert [o["id"] for o in nearby_250] == ["org-kishangarh", "org-jaipur"]
    assert nearby_250[0]["distanceKm"] < nearby_250[1]["distanceKm"]

    nearby_500 = client.get("/api/organizations?radiusKm=500", headers=h_ajmer).json()
    assert [o["id"] for o in nearby_500] == ["org-kishangarh", "org-jaipur"]

    filtered_250 = client.get(
        "/api/organizations?radiusKm=250&type=FACTORY&search=Jaipur",
        headers=h_ajmer,
    ).json()
    assert [o["id"] for o in filtered_250] == ["org-jaipur"]

    h_jaipur = {"Authorization": f"Bearer {create_access_token('org-jaipur', 'ORGANIZATION')}"}
    assert client.get("/api/organizations?radiusKm=50", headers=h_jaipur).json() == []

    h_pune = {"Authorization": f"Bearer {create_access_token('org-pune', 'ORGANIZATION')}"}
    pune_50 = client.get("/api/organizations?radiusKm=50", headers=h_pune).json()
    assert [o["id"] for o in pune_50] == ["org-pune-2"]
    print("3. Dynamic multi-city discovery, radius expansion (10/50/100/250/500 km), nearest-first sort, and filters: PASS")

    # 4. Org with invalid (0,0) coordinates gets [] for radiusKm=50 (no unfiltered fallback)
    h_zero = {"Authorization": f"Bearer {create_access_token('org-zero', 'ORGANIZATION')}"}
    assert client.get("/api/organizations?radiusKm=50", headers=h_zero).json() == []
    print("4. Invalid origin coordinates return [] instead of unfiltered fallback: PASS")

    # 5. Changing address without updated coordinates is rejected (422); valid update persists
    bad_addr_only = client.put(
        "/api/organizations/profile",
        headers=h_ajmer,
        json={"city": "Jaipur"},
    )
    assert bad_addr_only.status_code == 422

    bad_zero = client.put(
        "/api/organizations/profile",
        headers=h_ajmer,
        json={"city": "Jaipur", "lat": 0.0, "lng": 0.0},
    )
    assert bad_zero.status_code == 422

    ok_upd = client.put(
        "/api/organizations/profile",
        headers=h_ajmer,
        json={"address": "Plot 14, RIICO", "city": "Ajmer", "lat": 26.4521, "lng": 74.6412},
    )
    assert ok_upd.status_code == 200, ok_upd.text
    assert ok_upd.json()["lat"] == 26.4521
    assert ok_upd.json()["lng"] == 74.6412
    print("5. Profile update rejects stale/missing/invalid coords on address change and persists new coords: PASS")


if __name__ == "__main__":
    run_tests()
