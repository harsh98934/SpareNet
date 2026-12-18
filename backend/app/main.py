from pathlib import Path

from fastapi import APIRouter, FastAPI, HTTPException, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import get_settings
from app.routers import admin, auth, inventory, notifications, organizations, parts, requests

settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException):
    """Include both 'detail' and 'message' so frontend apiClient reads errors cleanly."""
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail, "message": str(exc.detail)},
        headers=exc.headers,
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError):
    """Return a clean human-readable 'message' alongside FastAPI's validation details."""
    first_error = exc.errors()[0] if exc.errors() else None
    msg = first_error.get("msg", "Validation error") if first_error else "Validation error"
    return JSONResponse(
        status_code=422,
        content={"detail": jsonable_encoder(exc.errors()), "message": msg},
    )


api_router = APIRouter(prefix="/api")


@api_router.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok"}


api_router.include_router(auth.router)
api_router.include_router(organizations.router)
api_router.include_router(inventory.router)
api_router.include_router(parts.router)
api_router.include_router(requests.router)
api_router.include_router(notifications.router)
api_router.include_router(admin.router)

app.include_router(api_router)

upload_path = Path(settings.UPLOAD_DIR)
upload_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(upload_path)), name="uploads")
