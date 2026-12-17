from uuid import uuid4

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.notification import Notification
from app.models.organization import Organization
from app.schemas.auth import (
    AuthResponse,
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    UserOut,
)
from app.utils.enums import PartVisibility, UserRole, VerificationStatus


def register_organization(db: Session, payload: RegisterRequest) -> AuthResponse:
    """Register a new industrial organization (never ADMIN) and return JWT + user."""
    normalized_email = payload.email.strip().lower()

    existing = db.scalar(
        select(Organization).where(func.lower(Organization.email) == normalized_email)
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An organization with this email already exists.",
        )

    org_id = f"org-{uuid4().hex[:12]}"
    new_org = Organization(
        id=org_id,
        name=payload.name.strip(),
        type=payload.type.value,
        contact_person=payload.contact_person.strip(),
        email=normalized_email,
        phone=payload.phone.strip(),
        password_hash=hash_password(payload.password),
        address=payload.address.strip(),
        city=payload.city.strip(),
        industrial_area=payload.industrial_area.strip(),
        lat=float(payload.lat),
        lng=float(payload.lng),
        verification_status=VerificationStatus.PENDING.value,
        is_active=True,
        role=UserRole.ORGANIZATION.value,
        default_visibility=PartVisibility.PUBLIC.value,
    )
    db.add(new_org)

    welcome_notification = Notification(
        id=f"notif-{uuid4().hex[:12]}",
        organization_id=org_id,
        type="VERIFICATION_UPDATE",
        title="Registration Submitted — Pending Verification",
        description=(
            "Your organization profile is under review by SpareLink Admin. "
            "You can set up your inventory in the meantime."
        ),
        related_id=None,
        is_read=False,
    )
    db.add(welcome_notification)

    db.commit()
    db.refresh(new_org)

    token = create_access_token(subject=new_org.id, role=new_org.role)
    return AuthResponse(token=token, user=UserOut.model_validate(new_org))


def login_user(db: Session, payload: LoginRequest) -> AuthResponse:
    """Authenticate an organization or admin user by email/password and return JWT + user."""
    normalized_email = payload.email.strip().lower()
    user = db.scalar(
        select(Organization).where(func.lower(Organization.email) == normalized_email)
    )

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This organization account has been deactivated.",
        )

    token = create_access_token(subject=user.id, role=user.role)
    return AuthResponse(token=token, user=UserOut.model_validate(user))


def get_authenticated_user(current_user: Organization) -> UserOut:
    """Return the safe user representation for /api/auth/me."""
    return UserOut.model_validate(current_user)


def forgot_password(payload: ForgotPasswordRequest) -> MessageResponse:
    """Return a neutral response without revealing whether the email exists."""
    return MessageResponse(
        message=(
            "If an account exists for this email address, password reset instructions "
            "will be sent once email delivery is configured."
        )
    )
