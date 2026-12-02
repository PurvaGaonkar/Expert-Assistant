from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.core.config import settings
from app.db.mongo import get_db
from app.dependencies import get_current_user
from app.models.common import parse_object_id
from app.schemas.document import DocumentOut

router = APIRouter(prefix="/api/documents", tags=["Documents"])

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB


def serialize_document(doc: dict) -> DocumentOut:
    return DocumentOut(
        id=str(doc["_id"]),
        filename=doc["filename"],
        content_type=doc.get("content_type", "application/octet-stream"),
        size_bytes=int(doc["size_bytes"]),
        owner_id=doc["owner_id"],
        created_at=doc["created_at"],
    )


def _get_upload_root() -> Path:
    upload_root = Path(settings.UPLOAD_DIR).resolve()
    upload_root.mkdir(parents=True, exist_ok=True)
    return upload_root


@router.get("", response_model=list[DocumentOut])
async def list_documents(current_user: dict = Depends(get_current_user)):
    db = get_db()
    cursor = db.documents.find({"owner_id": current_user["id"]}).sort(
        "created_at", -1
    )
    docs = await cursor.to_list(length=200)
    return [serialize_document(d) for d in docs]


@router.post("", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    raw_name = Path(file.filename or "document").name.strip() or "document"
    content = await file.read(MAX_UPLOAD_BYTES + 1)
    await file.close()

    if len(content) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file cannot be empty.",
        )

    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File exceeds the 10 MB upload limit.",
        )

    upload_root = _get_upload_root()
    stored_name = f"{uuid4().hex}_{raw_name}"
    dest_path = (upload_root / stored_name).resolve()
    if not dest_path.is_relative_to(upload_root):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid filename.",
        )

    dest_path.write_bytes(content)

    db = get_db()
    now = datetime.now(timezone.utc)
    doc = {
        "filename": raw_name,
        "stored_name": stored_name,
        "content_type": file.content_type or "application/octet-stream",
        "size_bytes": len(content),
        "owner_id": current_user["id"],
        "created_at": now,
    }
    result = await db.documents.insert_one(doc)
    doc["_id"] = result.inserted_id
    return serialize_document(doc)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: str,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    oid = parse_object_id(document_id)
    doc = await db.documents.find_one_and_delete(
        {"_id": oid, "owner_id": current_user["id"]}
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    stored_name = doc.get("stored_name")
    if isinstance(stored_name, str) and stored_name:
        upload_root = _get_upload_root()
        target = (upload_root / Path(stored_name).name).resolve()
        if target.is_relative_to(upload_root):
            target.unlink(missing_ok=True)
