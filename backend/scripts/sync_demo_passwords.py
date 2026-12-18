"""
One-time script to synchronize password_hash for the four seeded demo accounts
with the current SEED_*_PASSWORD values in backend/.env.

Usage (from SpareNet/backend/):
    python -m scripts.sync_demo_passwords            # Read-only validation (dry-run)
    python -m scripts.sync_demo_passwords --confirm  # Apply password_hash updates
"""

import argparse
import os
import sys
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import func, select
from sqlalchemy.orm import Session

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

load_dotenv(BACKEND_DIR / ".env")

from app.core.security import hash_password, verify_password  # noqa: E402
from app.db.session import SessionLocal  # noqa: E402
from app.models.organization import Organization  # noqa: E402
from app.utils.enums import OrganizationType, UserRole  # noqa: E402

DEMO_ACCOUNT_SPECS = [
    {
        "label": "ADMIN",
        "email_var": "SEED_ADMIN_EMAIL",
        "password_var": "SEED_ADMIN_PASSWORD",
        "expected_role": UserRole.ADMIN.value,
        "expected_type": OrganizationType.ADMIN.value,
    },
    {
        "label": "FACTORY",
        "email_var": "SEED_FACTORY_EMAIL",
        "password_var": "SEED_FACTORY_PASSWORD",
        "expected_role": UserRole.ORGANIZATION.value,
        "expected_type": OrganizationType.FACTORY.value,
    },
    {
        "label": "DEALER",
        "email_var": "SEED_DEALER_EMAIL",
        "password_var": "SEED_DEALER_PASSWORD",
        "expected_role": UserRole.ORGANIZATION.value,
        "expected_type": OrganizationType.DEALER.value,
    },
    {
        "label": "REPAIR_SHOP",
        "email_var": "SEED_REPAIR_EMAIL",
        "password_var": "SEED_REPAIR_PASSWORD",
        "expected_role": UserRole.ORGANIZATION.value,
        "expected_type": OrganizationType.REPAIR_SHOP.value,
    },
]


def _load_and_validate_env() -> list[dict[str, str]]:
    resolved: list[dict[str, str]] = []
    missing: list[str] = []

    for spec in DEMO_ACCOUNT_SPECS:
        email = os.getenv(spec["email_var"], "").strip().lower()
        password = os.getenv(spec["password_var"], "")
        if not email:
            missing.append(spec["email_var"])
        if not password:
            missing.append(spec["password_var"])
        elif len(password.encode("utf-8")) > 72:
            raise ValueError(
                f"{spec['password_var']} exceeds bcrypt's 72-byte UTF-8 limit."
            )
        resolved.append({**spec, "email": email, "password": password})

    if missing:
        raise ValueError(
            "Missing required environment variables: " + ", ".join(missing)
        )
    return resolved


def sync_demo_passwords(db: Session, *, confirm: bool = False) -> list[dict[str, str]]:
    """
    Validate all four seeded demo accounts and, if confirm=True, update only
    their password_hash values in a single atomic transaction.
    """
    accounts = _load_and_validate_env()
    results: list[dict[str, str]] = []

    try:
        matched_orgs: list[tuple[dict[str, str], Organization]] = []

        for acc in accounts:
            org = db.scalar(
                select(Organization).where(
                    func.lower(Organization.email) == acc["email"]
                )
            )
            if org is None:
                raise LookupError(
                    f"Account for {acc['label']} ({acc['email_var']}) was not found in database."
                )
            if org.role != acc["expected_role"] or org.type != acc["expected_type"]:
                raise ValueError(
                    f"Account {org.id} has role={org.role}/type={org.type}, "
                    f"expected role={acc['expected_role']}/type={acc['expected_type']}."
                )
            matched_orgs.append((acc, org))

        for acc, org in matched_orgs:
            already_matches = verify_password(acc["password"], org.password_hash)
            if confirm:
                org.password_hash = hash_password(acc["password"])
                status_text = "synchronized"
            else:
                status_text = "already matches" if already_matches else "needs sync"

            results.append(
                {
                    "label": acc["label"],
                    "id": org.id,
                    "status": status_text,
                }
            )

        if confirm:
            db.commit()

        return results
    except Exception:
        db.rollback()
        raise


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Synchronize password_hash for the four seeded SpareLink demo accounts."
    )
    parser.add_argument(
        "--confirm",
        action="store_true",
        help="Apply password_hash updates to the database. Without this flag, runs read-only validation.",
    )
    args = parser.parse_args()

    db = SessionLocal()
    try:
        results = sync_demo_passwords(db, confirm=args.confirm)
        if args.confirm:
            print("Demo password synchronization committed:")
        else:
            print("Read-only validation complete (no changes were made; pass --confirm to apply):")
        for item in results:
            print(f"  {item['label']} ({item['id']}): {item['status']}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
