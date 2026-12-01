from fastapi import APIRouter, HTTPException, Response, status
from pymongo import ASCENDING

from app.database import get_database
from app.schemas import EventCreate, EventResponse
from app.serializers import parse_object_id, serialize_doc

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("", response_model=list[EventResponse])
async def list_events() -> list[dict]:
    db = get_database()
    cursor = db["events"].find().sort("starts_at", ASCENDING)
    docs = await cursor.to_list(length=200)
    return [serialize_doc(doc) for doc in docs]


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
async def create_event(payload: EventCreate) -> dict:
    db = get_database()
    doc = {
        "title": payload.title.strip(),
        "description": payload.description,
        "starts_at": payload.starts_at,
        "ends_at": payload.ends_at,
        "location": payload.location.strip() if payload.location else None,
    }
    result = await db["events"].insert_one(doc)
    doc["_id"] = result.inserted_id
    return serialize_doc(doc)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(event_id: str) -> Response:
    db = get_database()
    object_id = parse_object_id(event_id)
    result = await db["events"].delete_one({"_id": object_id})
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found.",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
