import os
import sys

os.environ.setdefault("DATABASE_URL", "postgresql+psycopg2://postgres:test@localhost:6543/postgres")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-seed-verification")

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import verify_password
from app.db.session import Base
from app.models.organization import Organization
from app.models.part import Part
from scripts.seed import REQUIRED_SEED_ENV_VARS, seed_database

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


def _set_seed_env():
    os.environ["SEED_ADMIN_EMAIL"] = "admin@seed.test"
    os.environ["SEED_ADMIN_PASSWORD"] = "SeedAdmin@123"
    os.environ["SEED_FACTORY_EMAIL"] = "factory@seed.test"
    os.environ["SEED_FACTORY_PASSWORD"] = "SeedFactory@123"
    os.environ["SEED_DEALER_EMAIL"] = "dealer@seed.test"
    os.environ["SEED_DEALER_PASSWORD"] = "SeedDealer@123"
    os.environ["SEED_REPAIR_EMAIL"] = "repair@seed.test"
    os.environ["SEED_REPAIR_PASSWORD"] = "SeedRepair@123"


def run_tests():
    # 1. Missing env vars fail clearly
    for key in REQUIRED_SEED_ENV_VARS:
        os.environ.pop(key, None)
    with TestingSessionLocal() as db:
        try:
            seed_database(db)
            raise AssertionError("Expected ValueError for missing seed env vars")
        except ValueError as exc:
            assert "SEED_ADMIN_EMAIL" in str(exc)
    print("1. Missing SEED_* env vars rejected cleanly: PASS")

    # 2. First seed run creates 1 Admin + 3 Orgs + 8 Parts with hashed passwords
    _set_seed_env()
    with TestingSessionLocal() as db:
        summary1 = seed_database(db)
        assert summary1 == {
            "orgs_created": 4,
            "orgs_existing": 0,
            "parts_created": 8,
            "parts_existing": 0,
        }, summary1

        orgs = list(db.scalars(select(Organization)).all())
        parts = list(db.scalars(select(Part)).all())
        assert len(orgs) == 4
        assert len(parts) == 8

        admin = next(o for o in orgs if o.email == "admin@seed.test")
        assert admin.role == "ADMIN"
        assert admin.password_hash != "SeedAdmin@123"
        assert verify_password("SeedAdmin@123", admin.password_hash)

        factory = next(o for o in orgs if o.email == "factory@seed.test")
        assert factory.type == "FACTORY" and factory.role == "ORGANIZATION"
        assert verify_password("SeedFactory@123", factory.password_hash)

        assert all(p.reserved_quantity == 0 and p.quantity >= 0 for p in parts)
    print("2. Initial seed creates 1 Admin, 3 Orgs, 8 Parts with bcrypt hashes: PASS")

    # 3. Second seed run is idempotent and does NOT overwrite existing data/passwords
    os.environ["SEED_FACTORY_PASSWORD"] = "ChangedPassword@999"
    with TestingSessionLocal() as db:
        factory = db.scalar(select(Organization).where(Organization.email == "factory@seed.test"))
        factory.name = "Custom Renamed Factory"
        db.commit()

        summary2 = seed_database(db)
        assert summary2 == {
            "orgs_created": 0,
            "orgs_existing": 4,
            "parts_created": 0,
            "parts_existing": 8,
        }, summary2

        factory_after = db.scalar(select(Organization).where(Organization.email == "factory@seed.test"))
        assert factory_after.name == "Custom Renamed Factory"
        assert verify_password("SeedFactory@123", factory_after.password_hash)
        assert not verify_password("ChangedPassword@999", factory_after.password_hash)
    print("3. Idempotent re-run creates 0 duplicates & preserves existing data/passwords: PASS")


if __name__ == "__main__":
    run_tests()
