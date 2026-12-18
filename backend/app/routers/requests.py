from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import require_organization
from app.db.session import get_db
from app.models.organization import Organization
from app.schemas.request import RequestCreate, RequestOut, RequestStatusUpdate
from app.services import request_service

router = APIRouter(prefix="/requests", tags=["Requests"])


@router.get("", response_model=list[RequestOut])
def get_requests(
    tab: str = Query(default="incoming"),
    view: str = Query(default="active"),
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return request_service.list_requests(db, current_org, tab=tab, view=view)


@router.get("/{request_id}", response_model=RequestOut)
def get_request_details(
    request_id: str,
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return request_service.get_request_by_id(db, current_org, request_id)


@router.post("", response_model=RequestOut, status_code=status.HTTP_201_CREATED)
def create_request(
    payload: RequestCreate,
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return request_service.create_request(db, current_org, payload)


@router.patch("/{request_id}/status", response_model=RequestOut)
def update_request_status(
    request_id: str,
    payload: RequestStatusUpdate,
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return request_service.update_request_status(db, current_org, request_id, payload)
