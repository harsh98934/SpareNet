"""
Idempotent database seed script for SpareLink.

Usage (from SpareNet/backend/):
    python -m scripts.seed
"""

import os
import sys
from pathlib import Path
from typing import Any
from uuid import uuid4

from dotenv import load_dotenv
from sqlalchemy import func, select
from sqlalchemy.orm import Session

# Ensure backend/ is on sys.path when invoked as `python scripts/seed.py`
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Load .env before importing app settings/session
load_dotenv(BACKEND_DIR / ".env")

from app.core.security import hash_password  # noqa: E402
from app.db.session import SessionLocal  # noqa: E402
from app.models.organization import Organization  # noqa: E402
from app.models.part import Part  # noqa: E402
from app.utils.enums import (  # noqa: E402
    OrganizationType,
    PartVisibility,
    UserRole,
    VerificationStatus,
    compute_part_availability,
)

REQUIRED_SEED_ENV_VARS = (
    "SEED_ADMIN_EMAIL",
    "SEED_ADMIN_PASSWORD",
    "SEED_FACTORY_EMAIL",
    "SEED_FACTORY_PASSWORD",
    "SEED_DEALER_EMAIL",
    "SEED_DEALER_PASSWORD",
    "SEED_REPAIR_EMAIL",
    "SEED_REPAIR_PASSWORD",
)


def _require_seed_env() -> dict[str, str]:
    values: dict[str, str] = {}
    missing: list[str] = []
    for key in REQUIRED_SEED_ENV_VARS:
        val = os.getenv(key, "").strip()
        if not val:
            missing.append(key)
        else:
            values[key] = val
    if missing:
        raise ValueError(
            "Missing required seed environment variables: " + ", ".join(missing)
        )
    return values


def _build_seed_accounts(env: dict[str, str]) -> list[dict[str, Any]]:
    return [
        {
            "key": "admin",
            "id": "admin-1",
            "name": "SpareLink Network Administration",
            "type": OrganizationType.ADMIN.value,
            "contact_person": "System Administrator",
            "email": env["SEED_ADMIN_EMAIL"].lower(),
            "password": env["SEED_ADMIN_PASSWORD"],
            "phone": "+91 20 2712 0000",
            "address": "SpareLink Operations Center, Shivajinagar",
            "city": "Pune",
            "industrial_area": "Central Operations",
            "lat": 18.5308,
            "lng": 73.8475,
            "verification_status": VerificationStatus.VERIFIED.value,
            "role": UserRole.ADMIN.value,
            "default_visibility": PartVisibility.PUBLIC.value,
        },
        {
            "key": "factory",
            "id": "org-1",
            "name": "Apex Precision Auto Components Pvt. Ltd.",
            "type": OrganizationType.FACTORY.value,
            "contact_person": "Rajesh Kulkarni",
            "email": env["SEED_FACTORY_EMAIL"].lower(),
            "password": env["SEED_FACTORY_PASSWORD"],
            "phone": "+91 98220 45101",
            "address": "Plot E-42, MIDC Bhosari, Sector 7",
            "city": "Pune",
            "industrial_area": "Bhosari MIDC",
            "lat": 18.6298,
            "lng": 73.8475,
            "verification_status": VerificationStatus.VERIFIED.value,
            "role": UserRole.ORGANIZATION.value,
            "default_visibility": PartVisibility.PUBLIC.value,
        },
        {
            "key": "dealer",
            "id": "org-2",
            "name": "Bharat Industrial Spares & Bearings Co.",
            "type": OrganizationType.DEALER.value,
            "contact_person": "Suresh Deshmukh",
            "email": env["SEED_DEALER_EMAIL"].lower(),
            "password": env["SEED_DEALER_PASSWORD"],
            "phone": "+91 98230 78202",
            "address": "Gate 14, Chakan Industrial Area Phase II",
            "city": "Pune",
            "industrial_area": "Chakan MIDC",
            "lat": 18.7586,
            "lng": 73.8619,
            "verification_status": VerificationStatus.VERIFIED.value,
            "role": UserRole.ORGANIZATION.value,
            "default_visibility": PartVisibility.PUBLIC.value,
        },
        {
            "key": "repair",
            "id": "org-3",
            "name": "Shree Ganesh Electro-Mech Repair Works",
            "type": OrganizationType.REPAIR_SHOP.value,
            "contact_person": "Vikram Joshi",
            "email": env["SEED_REPAIR_EMAIL"].lower(),
            "password": env["SEED_REPAIR_PASSWORD"],
            "phone": "+91 97650 33903",
            "address": "Shed B-11, Pimpri Industrial Estate",
            "city": "Pune",
            "industrial_area": "Pimpri MIDC",
            "lat": 18.6186,
            "lng": 73.8037,
            "verification_status": VerificationStatus.VERIFIED.value,
            "role": UserRole.ORGANIZATION.value,
            "default_visibility": PartVisibility.NETWORK_ONLY.value,
        },
    ]


def _build_seed_parts(org_ids_by_key: dict[str, str]) -> list[dict[str, Any]]:
    return [
        {
            "organization_id": org_ids_by_key["dealer"],
            "name": "Deep Groove Ball Bearing 6205-2RS",
            "part_number": "SKF-6205-2RS",
            "category": "Bearings",
            "brand": "SKF",
            "model": "6205-2RS",
            "specifications": "ID 25mm, OD 52mm, Width 15mm, Rubber Sealed",
            "quantity": 28,
            "price": 680.0,
            "visibility": PartVisibility.PUBLIC.value,
            "description": "Double rubber sealed deep groove ball bearing for electric motors.",
        },
        {
            "organization_id": org_ids_by_key["dealer"],
            "name": "3-Phase Induction Motor 5 HP",
            "part_number": "ABB-M2BAX-5HP",
            "category": "Motors",
            "brand": "ABB",
            "model": "M2BAX 112M4",
            "specifications": "5 HP / 3.7 kW, 415V, 1440 RPM, IE2, B3 Foot",
            "quantity": 3,
            "price": 24500.0,
            "visibility": PartVisibility.PUBLIC.value,
            "description": "Industrial 3-phase squirrel cage induction motor.",
        },
        {
            "organization_id": org_ids_by_key["dealer"],
            "name": "Classical V-Belt B-52",
            "part_number": "FEN-B52",
            "category": "Belts",
            "brand": "Fenner",
            "model": "B-52",
            "specifications": "Top width 17mm, Inside length 1320mm",
            "quantity": 45,
            "price": 420.0,
            "visibility": PartVisibility.PUBLIC.value,
            "description": "Heavy duty classical V-belt for compressor drives.",
        },
        {
            "organization_id": org_ids_by_key["factory"],
            "name": "Spherical Roller Bearing 22212 E",
            "part_number": "SKF-22212-E",
            "category": "Bearings",
            "brand": "SKF",
            "model": "22212 E",
            "specifications": "ID 60mm, OD 110mm, Width 28mm, Self-aligning",
            "quantity": 6,
            "price": 4200.0,
            "visibility": PartVisibility.PUBLIC.value,
            "description": "Surplus high-load spherical roller bearing from Line 2 spares.",
        },
        {
            "organization_id": org_ids_by_key["factory"],
            "name": "HTD Timing Belt 8M-1200-30",
            "part_number": "GAT-1200-8M",
            "category": "Belts",
            "brand": "Gates",
            "model": "PowerGrip HTD 8M",
            "specifications": "Pitch 8mm, Length 1200mm, Width 30mm",
            "quantity": 9,
            "price": 2450.0,
            "visibility": PartVisibility.PUBLIC.value,
            "description": "High-torque synchronous drive belt.",
        },
        {
            "organization_id": org_ids_by_key["factory"],
            "name": "High-Speed CNC Spindle Motor 7.5 kW",
            "part_number": "FAN-A06B-75",
            "category": "Motors",
            "brand": "Fanuc",
            "model": "BiI 112L",
            "specifications": "7.5 kW, 12000 RPM, Air-cooled, Internal spare",
            "quantity": 1,
            "price": 88000.0,
            "visibility": PartVisibility.PRIVATE.value,
            "description": "Internal critical spare for CNC machining center.",
        },
        {
            "organization_id": org_ids_by_key["repair"],
            "name": "Flameproof Motor 10 HP",
            "part_number": "CG-FLP-10HP",
            "category": "Motors",
            "brand": "Crompton Greaves",
            "model": "E132M-4",
            "specifications": "10 HP, 415V, Ex-d IIC T4, IP55",
            "quantity": 2,
            "price": 52000.0,
            "visibility": PartVisibility.NETWORK_ONLY.value,
            "description": "Tested and certified flameproof induction motor.",
        },
        {
            "organization_id": org_ids_by_key["repair"],
            "name": "Inductive Proximity Sensor M12",
            "part_number": "OMR-E2E-X3D1",
            "category": "Sensors",
            "brand": "Omron",
            "model": "E2E-X3D1-N",
            "specifications": "M12, 3mm range, DC 2-wire NO, IP67",
            "quantity": 18,
            "price": 1450.0,
            "visibility": PartVisibility.PUBLIC.value,
            "description": "Cylindrical inductive proximity sensor for CNC lines.",
        },
    ]


def seed_database(db: Session) -> dict[str, int]:
    """
    Idempotently seed 1 Admin, 3 Organizations, and sample Parts inside a transaction.
    Returns counts of created and existing records.
    """
    env = _require_seed_env()
    accounts = _build_seed_accounts(env)

    summary = {
        "orgs_created": 0,
        "orgs_existing": 0,
        "parts_created": 0,
        "parts_existing": 0,
    }
    org_ids_by_key: dict[str, str] = {}

    try:
        for acc in accounts:
            existing_org = db.scalar(
                select(Organization).where(
                    func.lower(Organization.email) == acc["email"]
                )
            )
            if existing_org is not None:
                org_ids_by_key[acc["key"]] = existing_org.id
                summary["orgs_existing"] += 1
                continue

            org_id = acc["id"]
            if db.get(Organization, org_id) is not None:
                prefix = "admin" if acc["role"] == UserRole.ADMIN.value else "org"
                org_id = f"{prefix}-{uuid4().hex[:12]}"

            new_org = Organization(
                id=org_id,
                name=acc["name"],
                type=acc["type"],
                contact_person=acc["contact_person"],
                email=acc["email"],
                phone=acc["phone"],
                password_hash=hash_password(acc["password"]),
                address=acc["address"],
                city=acc["city"],
                industrial_area=acc["industrial_area"],
                lat=acc["lat"],
                lng=acc["lng"],
                verification_status=acc["verification_status"],
                is_active=True,
                role=acc["role"],
                default_visibility=acc["default_visibility"],
            )
            db.add(new_org)
            org_ids_by_key[acc["key"]] = org_id
            summary["orgs_created"] += 1

        db.flush()

        for part_data in _build_seed_parts(org_ids_by_key):
            existing_part = db.scalar(
                select(Part).where(
                    Part.organization_id == part_data["organization_id"],
                    Part.part_number == part_data["part_number"],
                )
            )
            if existing_part is not None:
                summary["parts_existing"] += 1
                continue

            qty = int(part_data["quantity"])
            new_part = Part(
                id=f"part-{uuid4().hex[:12]}",
                organization_id=part_data["organization_id"],
                name=part_data["name"],
                part_number=part_data["part_number"],
                category=part_data["category"],
                brand=part_data["brand"],
                model=part_data["model"],
                specifications=part_data["specifications"],
                quantity=qty,
                reserved_quantity=0,
                price=float(part_data["price"]),
                availability=compute_part_availability(qty),
                visibility=part_data["visibility"],
                description=part_data["description"],
                image_url="",
            )
            db.add(new_part)
            summary["parts_created"] += 1

        db.commit()
        return summary
    except Exception:
        db.rollback()
        raise


def main() -> None:
    db = SessionLocal()
    try:
        summary = seed_database(db)
        print("SpareLink database seeding complete:")
        print(
            f"  Organizations -> created: {summary['orgs_created']}, "
            f"already existing: {summary['orgs_existing']}"
        )
        print(
            f"  Parts         -> created: {summary['parts_created']}, "
            f"already existing: {summary['parts_existing']}"
        )
    finally:
        db.close()


if __name__ == "__main__":
    main()
