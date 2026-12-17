from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.dependencies import require_organization
from app.db.session import get_db
from app.models.organization import Organization
from app.schemas.part import (
    BulkUploadResponse,
    DeleteResponse,
    InventoryListResponse,
    PartCreate,
    PartOut,
    PartUpdate,
)
from app.services import inventory_service
from app.utils.enums import PartAvailability, PartVisibility

router = APIRouter(prefix="/inventory", tags=["Inventory"])


@router.get("", response_model=InventoryListResponse)
def get_own_inventory(
    search: str = Query(default=""),
    category: str = Query(default=""),
    sort_by: str = Query(default="updatedAt", alias="sortBy"),
    sort_order: str = Query(default="desc", alias="sortOrder"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=100),
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return inventory_service.list_own_inventory(
        db,
        current_org,
        search=search,
        category=category,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        limit=limit,
    )


@router.post("/upload", response_model=BulkUploadResponse)
def bulk_upload_inventory(
    file: UploadFile = File(...),
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return inventory_service.bulk_upload_inventory(db, current_org, file)


@router.get("/{part_id}", response_model=PartOut)
def get_own_part(
    part_id: str,
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return inventory_service.get_own_part(db, current_org, part_id)


@router.post("", response_model=PartOut, status_code=status.HTTP_201_CREATED)
def create_part(
    name: str = Form(...),
    part_number: str = Form(..., alias="partNumber"),
    category: str = Form(...),
    brand: str = Form(...),
    model: str = Form(default=""),
    specifications: str = Form(default=""),
    quantity: int = Form(...),
    price: float = Form(...),
    visibility: PartVisibility = Form(default=PartVisibility.PUBLIC),
    availability: PartAvailability | None = Form(default=None),
    description: str = Form(default=""),
    image_url: str = Form(default="", alias="imageUrl"),
    image_file: UploadFile | None = File(default=None, alias="imageFile"),
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    try:
        payload = PartCreate(
            name=name,
            part_number=part_number,
            category=category,
            brand=brand,
            model=model,
            specifications=specifications,
            quantity=quantity,
            price=price,
            visibility=visibility,
            availability=availability,
            description=description,
            image_url=image_url,
        )
    except ValidationError as exc:
        first_msg = exc.errors()[0].get("msg", "Invalid part data.") if exc.errors() else "Invalid part data."
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=first_msg,
        )
    return inventory_service.create_part(db, current_org, payload, image_file=image_file)


@router.put("/{part_id}", response_model=PartOut)
def update_part(
    part_id: str,
    payload: PartUpdate,
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return inventory_service.update_part(db, current_org, part_id, payload)


@router.delete("/{part_id}", response_model=DeleteResponse)
def delete_part(
    part_id: str,
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return inventory_service.delete_part(db, current_org, part_id)
