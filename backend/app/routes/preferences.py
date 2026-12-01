from fastapi import APIRouter
from pymongo import ReturnDocument

from app.database import get_database
from app.schemas import (
    WorkspacePreferencesResponse,
    WorkspacePreferencesUpdate,
)

router = APIRouter(prefix="/api/preferences", tags=["preferences"])

PREFERENCES_KEY = "default"


@router.get("", response_model=WorkspacePreferencesResponse)
async def get_preferences() -> dict:
    db = get_database()
    doc = await db["preferences"].find_one({"key": PREFERENCES_KEY})
    if doc is None:
        return WorkspacePreferencesResponse().model_dump()
    return WorkspacePreferencesResponse(
        theme=doc.get("theme", "system"),
        compact_mode=bool(doc.get("compact_mode", False)),
        default_task_priority=doc.get("default_task_priority", "medium"),
        daily_digest=bool(doc.get("daily_digest", False)),
    ).model_dump()


@router.patch("", response_model=WorkspacePreferencesResponse)
async def update_preferences(payload: WorkspacePreferencesUpdate) -> dict:
    db = get_database()
    updates = payload.model_dump(exclude_none=True)

    defaults = WorkspacePreferencesResponse().model_dump()
    insert_defaults = {
        key: value for key, value in defaults.items() if key not in updates
    }
    insert_defaults["key"] = PREFERENCES_KEY

    updated = await db["preferences"].find_one_and_update(
        {"key": PREFERENCES_KEY},
        {"$set": updates, "$setOnInsert": insert_defaults},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return WorkspacePreferencesResponse(
        theme=updated.get("theme", "system"),
        compact_mode=bool(updated.get("compact_mode", False)),
        default_task_priority=updated.get("default_task_priority", "medium"),
        daily_digest=bool(updated.get("daily_digest", False)),
    ).model_dump()
