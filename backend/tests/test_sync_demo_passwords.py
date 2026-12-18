import os
import sys

os.environ.setdefault("DATABASE_URL", "postgresql+psycopg2://postgres:test@localhost:6543/postgres")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-sync-verification")

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import hash_password, verify_password
from app.db.session import Base
from app.models.notification import Notification
from app.models.organization import Organization
from app.models.part import Part
from app.models.request import PartRequest, RequestStatusHistory
from app.utils.enums import (
    OrganizationType,
    PartAvailability,
    PartVisibility,
    RequestStatus,
    UrgencyLevel,
    UserRole,
    VerificationStatus,
)
from scripts.sync_demo_passwords import sync_demo_passwords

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


def _set_sync_env():
    os.environ["SEED_ADMIN_EMAIL"] = "admin@sync.test"
    os.environ["SEED_ADMIN_PASSWORD"] = "NewAdmin@123"
    os.environ["SEED_FACTORY_EMAIL"] = "factory@sync.test"
    os.environ["SEED_FACTORY_PASSWORD"] = "NewFactory@123"
    os.environ["SEED_DEALER_EMAIL"] = "dealer@sync.test"
    os.environ["SEED_DEALER_PASSWORD"] = "NewDealer@123"
    os.environ["SEED_REPAIR_EMAIL"] = "repair@sync.test"
    os.environ["SEED_REPAIR_PASSWORD"] = "NewRepair@123"


def _seed_initial_records():
    with TestingSessionLocal() as db:
        old_hash = hash_password("OldPassword@123")
        db.add_all(
            [
                Organization(
                    id="admin-1",
                    name="SpareLink Admin",
                    type=OrganizationType.ADMIN.value,
                    contact_person="Admin",
                    email="admin@sync.test",
                    phone="00000000",
                    password_hash=old_hash,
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
                Organization(
                    id="org-1",
                    name="Apex Factory",
                    type=OrganizationType.FACTORY.value,
                    contact_person="Raj",
                    email="factory@sync.test",
                    phone="9822011111",
                    password_hash=old_hash,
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
                    id="org-2",
                    name="Bharat Dealer",
                    type=OrganizationType.DEALER.value,
                    contact_person="Suresh",
                    email="dealer@sync.test",
                    phone="9823022222",
                    password_hash=old_hash,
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
                    id="org-3",
                    name="Ganesh Repair",
                    type=OrganizationType.REPAIR_SHOP.value,
                    contact_person="Vikram",
                    email="repair@sync.test",
                    phone="9765033333",
                    password_hash=old_hash,
                    address="Shed B-11",
                    city="Pune",
                    industrial_area="Pimpri MIDC",
                    lat=18.6186,
                    lng=73.8037,
                    verification_status=VerificationStatus.VERIFIED.value,
                    is_active=True,
                    role=UserRole.ORGANIZATION.value,
                    default_visibility=PartVisibility.NETWORK_ONLY.value,
                ),
                Part(
                    id="part-sync-1",
                    organization_id="org-2",
                    name="Bearing 6205",
                    part_number="SKF-6205",
                    category="Bearings",
                    brand="SKF",
                    quantity=10,
                    reserved_quantity=2,
                    price=680.0,
                    availability=PartAvailability.AVAILABLE.value,
                    visibility=PartVisibility.PUBLIC.value,
                ),
                PartRequest(
                    id="REQ-SYNC-1",
                    part_id="part-sync-1",
                    requester_org_id="org-1",
                    supplier_org_id="org-2",
                    part_name="Bearing 6205",
                    part_number="SKF-6205",
                    category="Bearings",
                    quantity=2,
                    urgency=UrgencyLevel.HIGH.value,
                    required_date="2026-12-25",
                    status=RequestStatus.RESERVED.value,
                    has_active_reservation=True,
                ),
                RequestStatusHistory(
                    request_id="REQ-SYNC-1",
                    status=RequestStatus.RESERVED.value,
                    note="Reserved",
                ),
                Notification(
                    id="notif-sync-1",
                    organization_id="org-1",
                    type="REQUEST_RESERVED",
                    title="Reserved",
                    description="2 units reserved",
                    related_id="REQ-SYNC-1",
                    is_read=False,
                ),
            ]
        )
        db.commit()


def _org_snapshot(org: Organization) -> tuple:
    return (
        org.id,
        org.name,
        org.type,
        org.contact_person,
        org.email,
        org.phone,
        org.address,
        org.city,
        org.industrial_area,
        org.lat,
        org.lng,
        org.verification_status,
        org.is_active,
        org.role,
        org.default_visibility,
    )


def run_tests():
    _set_sync_env()
    _seed_initial_records()

    # 1. Dry-run leaves all hashes unchanged
    with TestingSessionLocal() as db:
        dry = sync_demo_passwords(db, confirm=False)
        assert all(item["status"] == "needs sync" for item in dry), dry
        for oid in ("admin-1", "org-1", "org-2", "org-3"):
            assert verify_password("OldPassword@123", db.get(Organization, oid).password_hash)
    print("1. Dry-run leaves all password hashes unchanged: PASS")

    # 2 & 3. Confirm updates ONLY password_hash for all 4 accounts, leaving inventory & related records intact
    with TestingSessionLocal() as db:
        before_orgs = {
            oid: _org_snapshot(db.get(Organization, oid))
            for oid in ("admin-1", "org-1", "org-2", "org-3")
        }
        before_part = db.get(Part, "part-sync-1")
        part_snap = (before_part.quantity, before_part.reserved_quantity, before_part.price, before_part.name)
        req_snap = (
            db.get(PartRequest, "REQ-SYNC-1").status,
            db.get(PartRequest, "REQ-SYNC-1").has_active_reservation,
        )
        notif_snap = db.get(Notification, "notif-sync-1").is_read

        applied = sync_demo_passwords(db, confirm=True)
        assert all(item["status"] == "synchronized" for item in applied), applied

        expected_pws = {
            "admin-1": "NewAdmin@123",
            "org-1": "NewFactory@123",
            "org-2": "NewDealer@123",
            "org-3": "NewRepair@123",
        }
        for oid, pw in expected_pws.items():
            org = db.get(Organization, oid)
            assert verify_password(pw, org.password_hash)
            assert _org_snapshot(org) == before_orgs[oid], f"Non-password fields changed for {oid}"

        after_part = db.get(Part, "part-sync-1")
        assert (after_part.quantity, after_part.reserved_quantity, after_part.price, after_part.name) == part_snap
        assert (
            db.get(PartRequest, "REQ-SYNC-1").status,
            db.get(PartRequest, "REQ-SYNC-1").has_active_reservation,
        ) == req_snap
        assert db.get(Notification, "notif-sync-1").is_read == notif_snap
        assert len(list(db.scalars(select(Organization)).all())) == 4
        assert len(list(db.scalars(select(Part)).all())) == 1
    print("2 & 3. Only password_hash updated; inventory & related records unchanged: PASS")

    # 4. Missing account rolls back entire transaction
    with TestingSessionLocal() as db:
        os.environ["SEED_REPAIR_EMAIL"] = "missing@sync.test"
        os.environ["SEED_ADMIN_PASSWORD"] = "ShouldRollbackAdmin@123"
        try:
            sync_demo_passwords(db, confirm=True)
            raise AssertionError("Expected LookupError for missing account")
        except LookupError:
            pass
        assert verify_password("NewAdmin@123", db.get(Organization, "admin-1").password_hash)
        assert not verify_password("ShouldRollbackAdmin@123", db.get(Organization, "admin-1").password_hash)
    print("4. Missing account rolls back entire transaction: PASS")

    # 5. Incorrect role or organization type rolls back entire transaction
    _set_sync_env()
    with TestingSessionLocal() as db:
        dealer = db.get(Organization, "org-2")
        dealer.type = OrganizationType.FACTORY.value  # Mismatch: expected DEALER
        db.commit()

        os.environ["SEED_ADMIN_PASSWORD"] = "ShouldRollbackMismatch@123"
        try:
            sync_demo_passwords(db, confirm=True)
            raise AssertionError("Expected ValueError for role/type mismatch")
        except ValueError:
            pass

        assert verify_password("NewAdmin@123", db.get(Organization, "admin-1").password_hash)
        assert not verify_password("ShouldRollbackMismatch@123", db.get(Organization, "admin-1").password_hash)
    print("5. Incorrect role/type rolls back entire transaction: PASS")


if __name__ == "__main__":
    run_tests()
