import os
import sys

os.environ.setdefault("DATABASE_URL", "postgresql+psycopg2://postgres:test@localhost:6543/postgres")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-notifications-verification")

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
from app.models.notification import Notification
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
        db.add_all(
            [
                Organization(
                    id="org-notif-1",
                    name="Notif Org One",
                    type=OrganizationType.FACTORY.value,
                    contact_person="Raj",
                    email="n1@notif.test",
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
                    id="org-notif-2",
                    name="Notif Org Two",
                    type=OrganizationType.DEALER.value,
                    contact_person="Suresh",
                    email="n2@notif.test",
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
                Notification(
                    id="n-1",
                    organization_id="org-notif-1",
                    type="INCOMING_REQUEST",
                    title="Request 1",
                    description="Unread 1",
                    is_read=False,
                ),
                Notification(
                    id="n-2",
                    organization_id="org-notif-1",
                    type="INCOMING_REQUEST",
                    title="Request 2",
                    description="Unread 2",
                    is_read=False,
                ),
                Notification(
                    id="n-3",
                    organization_id="org-notif-1",
                    type="INCOMING_REQUEST",
                    title="Request 3",
                    description="Unread 3",
                    is_read=False,
                ),
            ]
        )
        db.commit()


def run_tests():
    seed_data()
    h1 = {"Authorization": f"Bearer {create_access_token('org-notif-1', 'ORGANIZATION')}"}
    h2 = {"Authorization": f"Bearer {create_access_token('org-notif-2', 'ORGANIZATION')}"}

    # Initial unread count is 3
    res0 = client.get("/api/notifications", headers=h1)
    assert res0.status_code == 200
    assert res0.json()["unreadCount"] == 3

    # Mark one read -> unreadCount becomes 2 and persists on refetch
    r_one = client.patch("/api/notifications/n-1/read", headers=h1)
    assert r_one.status_code == 200
    assert r_one.json()["isRead"] is True
    assert client.get("/api/notifications?filter=unread", headers=h1).json()["unreadCount"] == 2
    print("1. Individual mark-read decrements unreadCount and persists: PASS")

    # Cross-org mark read blocked (403)
    assert client.patch("/api/notifications/n-2/read", headers=h2).status_code == 403
    print("2. Cross-organization notification mark-read rejected (403): PASS")

    # Mark all read -> unreadCount becomes 0 and persists on refetch
    r_all = client.patch("/api/notifications/read-all", headers=h1)
    assert r_all.status_code == 200
    assert r_all.json()["success"] is True

    after_all = client.get("/api/notifications", headers=h1).json()
    assert after_all["unreadCount"] == 0
    assert len(after_all["items"]) == 3
    assert all(item["isRead"] is True for item in after_all["items"])
    assert client.get("/api/notifications?filter=unread", headers=h1).json()["unreadCount"] == 0
    print("3. Mark-all-read sets unreadCount to 0 while preserving notification history: PASS")


if __name__ == "__main__":
    run_tests()
