import logging
import math
import urllib.error
import urllib.request
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status
from sqlalchemy import asc, desc, or_, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.organization import Organization
from app.models.part import Part
from app.schemas.part import (
    BulkUploadResponse,
    DeleteResponse,
    InventoryListResponse,
    PartCreate,
    PartOut,
    PartUpdate,
)
from app.utils.enums import PartAvailability, PartVisibility, compute_part_availability
from app.utils.file_parser import parse_inventory_bytes

logger = logging.getLogger(__name__)

ALLOWED_IMAGE_MIME_BY_EXT: dict[str, set[str]] = {
    ".png": {"image/png"},
    ".jpg": {"image/jpeg", "image/jpg"},
    ".jpeg": {"image/jpeg", "image/jpg"},
    ".webp": {"image/webp"},
    ".gif": {"image/gif"},
}
MAX_IMAGE_BYTES = 4 * 1024 * 1024  # 4 MB (leaves headroom under Vercel's 4.5 MB limit)


def _matches_magic_bytes(ext: str, content: bytes) -> bool:
    """Verify file signature matches the declared image extension."""
    if ext == ".png":
        return content.startswith(b"\x89PNG\r\n\x1a\n")
    if ext in {".jpg", ".jpeg"}:
        return content.startswith(b"\xff\xd8\xff")
    if ext == ".gif":
        return content.startswith(b"GIF87a") or content.startswith(b"GIF89a")
    if ext == ".webp":
        return len(content) >= 12 and content[:4] == b"RIFF" and content[8:12] == b"WEBP"
    return False


def _save_image_file(image_file: UploadFile) -> str:
    """Validate extension, MIME type, size, and magic bytes, then save image safely."""
    filename = image_file.filename or ""
    ext = Path(filename).suffix.lower()
    allowed_mimes = ALLOWED_IMAGE_MIME_BY_EXT.get(ext)
    if not allowed_mimes:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Unsupported image format. Allowed: png, jpg, jpeg, webp, gif.",
        )

    content_type = (image_file.content_type or "").split(";")[0].strip().lower()
    if content_type not in allowed_mimes:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Image MIME type does not match the file extension.",
        )

    content = image_file.file.read()
    if len(content) == 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Uploaded image file is empty.",
        )
    if len(content) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Image size exceeds the 4 MB limit.",
        )

    if not _matches_magic_bytes(ext, content):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid image file content (signature mismatch).",
        )

    settings = get_settings()
    if settings.has_supabase_storage:
        stored_name = f"parts/part-{uuid4().hex}{ext}"
        return _upload_to_supabase_storage(stored_name, content, content_type, settings)

    if settings.is_serverless_env:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Image storage is not configured for serverless deployment.",
        )

    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)

    stored_name = f"part-{uuid4().hex}{ext}"
    dest = upload_dir / stored_name
    dest.write_bytes(content)
    return f"/uploads/{stored_name}"


def _supabase_storage_request(
    method: str,
    url: str,
    headers: dict[str, str],
    body: bytes | None = None,
) -> tuple[int, bytes]:
    """Execute an HTTP request against the Supabase Storage REST API."""
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.status, resp.read()


def _upload_to_supabase_storage(
    stored_name: str,
    content: bytes,
    content_type: str,
    settings,
) -> str:
    base_url = settings.SUPABASE_URL.strip().rstrip("/")
    bucket = settings.SUPABASE_STORAGE_BUCKET.strip() or "part-images"
    service_key = settings.SUPABASE_SERVICE_ROLE_KEY.strip()

    upload_url = f"{base_url}/storage/v1/object/{bucket}/{stored_name}"
    headers = {
        "Authorization": f"Bearer {service_key}",
        "apikey": service_key,
        "Content-Type": content_type,
        "x-upsert": "false",
    }
    try:
        _supabase_storage_request("POST", upload_url, headers, body=content)
    except (urllib.error.HTTPError, urllib.error.URLError, OSError) as exc:
        logger.error("Supabase Storage upload failed for object %s: %s", stored_name, exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to upload part image to storage.",
        ) from exc

    return f"{base_url}/storage/v1/object/public/{bucket}/{stored_name}"


def _cleanup_local_image(image_url: str) -> None:
    """Safely remove a stored part image (local /uploads/ or Supabase Storage) without failing on missing files."""
    if not image_url:
        return

    settings = get_settings()
    if not image_url.startswith("/uploads/"):
        if settings.has_supabase_storage:
            base_url = settings.SUPABASE_URL.strip().rstrip("/")
            bucket = settings.SUPABASE_STORAGE_BUCKET.strip() or "part-images"
            public_prefix = f"{base_url}/storage/v1/object/public/{bucket}/"
            if image_url.startswith(public_prefix):
                object_path = image_url.removeprefix(public_prefix).lstrip("/")
                if object_path:
                    delete_url = f"{base_url}/storage/v1/object/{bucket}/{object_path}"
                    service_key = settings.SUPABASE_SERVICE_ROLE_KEY.strip()
                    headers = {
                        "Authorization": f"Bearer {service_key}",
                        "apikey": service_key,
                    }
                    try:
                        _supabase_storage_request("DELETE", delete_url, headers)
                    except (urllib.error.HTTPError, urllib.error.URLError, OSError) as exc:
                        logger.warning("Failed to delete Supabase Storage image %s: %s", object_path, exc)
        return

    rel_path = image_url.removeprefix("/uploads/").lstrip("/")
    if not rel_path:
        return

    upload_dir = Path(settings.UPLOAD_DIR).resolve()
    try:
        target = (upload_dir / rel_path).resolve()
        if not target.is_relative_to(upload_dir) or target == upload_dir:
            logger.warning("Blocked image cleanup outside upload directory: %s", image_url)
            return
        if target.is_file():
            target.unlink()
    except OSError as exc:
        logger.warning("Failed to remove deleted part image %s: %s", image_url, exc)


def list_own_inventory(
    db: Session,
    current_org: Organization,
    *,
    search: str = "",
    category: str = "",
    sort_by: str = "updatedAt",
    sort_order: str = "desc",
    page: int = 1,
    limit: int = 10,
) -> InventoryListResponse:
    stmt = select(Part).where(Part.organization_id == current_org.id)

    if search.strip():
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Part.name.ilike(pattern),
                Part.part_number.ilike(pattern),
                Part.brand.ilike(pattern),
                Part.model.ilike(pattern),
            )
        )

    if category.strip():
        stmt = stmt.where(Part.category == category.strip())

    order_fn = asc if sort_order.lower() == "asc" else desc
    if sort_by == "quantity":
        stmt = stmt.order_by(order_fn(Part.quantity))
    elif sort_by == "price":
        stmt = stmt.order_by(order_fn(Part.price))
    else:
        stmt = stmt.order_by(order_fn(Part.updated_at))

    all_matching = list(db.scalars(stmt).all())
    total = len(all_matching)
    safe_limit = max(1, min(limit, 100))
    total_pages = max(1, math.ceil(total / safe_limit))
    safe_page = min(max(1, page), total_pages)
    start = (safe_page - 1) * safe_limit
    paged = all_matching[start : start + safe_limit]

    return InventoryListResponse(
        items=[PartOut.model_validate(p) for p in paged],
        total=total,
        page=safe_page,
        total_pages=total_pages,
    )


def get_own_part(db: Session, current_org: Organization, part_id: str) -> PartOut:
    part = db.get(Part, part_id)
    if not part or part.organization_id != current_org.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inventory item not found.",
        )
    return PartOut.model_validate(part)


def create_part(
    db: Session,
    current_org: Organization,
    payload: PartCreate,
    image_file: UploadFile | None = None,
) -> PartOut:
    image_url = payload.image_url.strip() if payload.image_url else ""
    uploaded_image_url: str | None = None
    if image_file is not None and image_file.filename:
        image_url = _save_image_file(image_file)
        uploaded_image_url = image_url

    availability = (
        payload.availability.value
        if payload.availability is not None
        else compute_part_availability(payload.quantity)
    )

    new_part = Part(
        id=f"part-{uuid4().hex[:12]}",
        organization_id=current_org.id,
        name=payload.name.strip(),
        part_number=payload.part_number.strip(),
        category=payload.category.strip(),
        brand=payload.brand.strip(),
        model=payload.model.strip(),
        specifications=payload.specifications.strip(),
        quantity=payload.quantity,
        price=float(payload.price),
        availability=availability,
        visibility=payload.visibility.value,
        description=payload.description.strip(),
        image_url=image_url,
    )
    try:
        db.add(new_part)
        db.commit()
        db.refresh(new_part)
    except Exception:
        db.rollback()
        if uploaded_image_url:
            _cleanup_local_image(uploaded_image_url)
        raise
    return PartOut.model_validate(new_part)


def update_part(
    db: Session,
    current_org: Organization,
    part_id: str,
    payload: PartUpdate,
) -> PartOut:
    stmt = select(Part).where(Part.id == part_id)
    if db.bind is not None and db.bind.dialect.name == "postgresql":
        stmt = stmt.with_for_update()

    part = db.scalar(stmt)
    if not part:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inventory item not found.",
        )
    if part.organization_id != current_org.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to modify this inventory item.",
        )

    updates = payload.model_dump(exclude_unset=True)
    new_quantity = updates.get("quantity")
    if new_quantity is not None and new_quantity < part.reserved_quantity:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=(
                f"Total quantity ({new_quantity}) cannot be less than currently "
                f"reserved stock ({part.reserved_quantity})."
            ),
        )

    for field, value in updates.items():
        if value is None:
            continue
        if field in {"visibility", "availability"}:
            setattr(part, field, value.value if hasattr(value, "value") else str(value))
        elif isinstance(value, str):
            setattr(part, field, value.strip())
        else:
            setattr(part, field, value)

    # Recompute availability from unreserved (available) stock unless explicitly overridden
    if "availability" not in updates or updates.get("availability") is None:
        part.availability = compute_part_availability(part.available_quantity)

    db.commit()
    db.refresh(part)
    return PartOut.model_validate(part)


def delete_part(
    db: Session,
    current_org: Organization,
    part_id: str,
) -> DeleteResponse:
    stmt = select(Part).where(Part.id == part_id)
    if db.bind is not None and db.bind.dialect.name == "postgresql":
        stmt = stmt.with_for_update()

    part = db.scalar(stmt)
    if not part:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inventory item not found.",
        )
    if part.organization_id != current_org.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete this inventory item.",
        )
    if part.reserved_quantity > 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot delete part with active reservations "
                f"({part.reserved_quantity} units reserved)."
            ),
        )

    image_url = part.image_url
    db.delete(part)
    db.commit()
    _cleanup_local_image(image_url)
    return DeleteResponse(success=True, id=part_id)


def bulk_upload_inventory(
    db: Session,
    current_org: Organization,
    file: UploadFile,
) -> BulkUploadResponse:
    if not file or not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload a .csv or .xlsx file.",
        )

    content = file.file.read()
    try:
        valid_rows, failed_count = parse_inventory_bytes(file.filename, content)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )

    created_parts: list[Part] = []
    for row in valid_rows:
        qty = row["quantity"]
        part = Part(
            id=f"part-{uuid4().hex[:12]}",
            organization_id=current_org.id,
            name=row["name"],
            part_number=row["part_number"],
            category=row["category"],
            brand=row["brand"],
            model=row["model"],
            specifications=row["specifications"],
            quantity=qty,
            price=row["price"],
            availability=compute_part_availability(qty),
            visibility=row.get("visibility", PartVisibility.PUBLIC.value),
            description=row["description"],
            image_url="",
        )
        db.add(part)
        created_parts.append(part)

    db.commit()
    for p in created_parts:
        db.refresh(p)

    return BulkUploadResponse(
        imported_count=len(created_parts),
        failed_count=failed_count,
        items=[PartOut.model_validate(p) for p in created_parts],
    )
