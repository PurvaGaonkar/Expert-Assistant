from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Response, status
from pymongo import DESCENDING, ReturnDocument

from app.database import get_database
from app.schemas import NoteCreate, NoteResponse, NoteUpdate
from app.serializers import parse_object_id, serialize_doc

router = APIRouter(prefix="/api/notes", tags=["notes"])


@router.get("", response_model=list[NoteResponse])
async def list_notes() -> list[dict]:
    db = get_database()
    cursor = db["notes"].find().sort("updated_at", DESCENDING)
    docs = await cursor.to_list(length=200)
    return [serialize_doc(doc) for doc in docs]


@router.post("", response_model=NoteResponse, status_code=status.HTTP_201_CREATED)
async def create_note(payload: NoteCreate) -> dict:
    db = get_database()
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "title": payload.title.strip(),
        "content": payload.content,
        "tags": [tag.strip() for tag in payload.tags if tag.strip()],
        "created_at": now,
        "updated_at": now,
    }
    result = await db["notes"].insert_one(doc)
    doc["_id"] = result.inserted_id
    return serialize_doc(doc)


@router.patch("/{note_id}", response_model=NoteResponse)
async def update_note(note_id: str, payload: NoteUpdate) -> dict:
    db = get_database()
    object_id = parse_object_id(note_id)
    updates = payload.model_dump(exclude_none=True)

    if "title" in updates and isinstance(updates["title"], str):
        updates["title"] = updates["title"].strip()
    if "tags" in updates and isinstance(updates["tags"], list):
        updates["tags"] = [tag.strip() for tag in updates["tags"] if tag.strip()]

    updates["updated_at"] = datetime.now(timezone.utc).isoformat()

    updated = await db["notes"].find_one_and_update(
        {"_id": object_id},
        {"$set": updates},
        return_document=ReturnDocument.AFTER,
    )
    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found.",
        )
    return serialize_doc(updated)


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_note(note_id: str) -> Response:
    db = get_database()
    object_id = parse_object_id(note_id)
    result = await db["notes"].delete_one({"_id": object_id})
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found.",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
