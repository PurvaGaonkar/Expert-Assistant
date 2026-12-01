from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Response, status
from pymongo import DESCENDING, ReturnDocument

from app.database import get_database
from app.schemas import TaskCreate, TaskResponse, TaskUpdate
from app.serializers import parse_object_id, serialize_doc

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.get("", response_model=list[TaskResponse])
async def list_tasks() -> list[dict]:
    db = get_database()
    cursor = db["tasks"].find().sort("created_at", DESCENDING)
    docs = await cursor.to_list(length=200)
    return [serialize_doc(doc) for doc in docs]


@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_task(payload: TaskCreate) -> dict:
    db = get_database()
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "title": payload.title.strip(),
        "priority": payload.priority,
        "status": "todo",
        "due_date": payload.due_date,
        "created_at": now,
        "updated_at": now,
    }
    result = await db["tasks"].insert_one(doc)
    doc["_id"] = result.inserted_id
    return serialize_doc(doc)


@router.patch("/{task_id}", response_model=TaskResponse)
async def update_task(task_id: str, payload: TaskUpdate) -> dict:
    db = get_database()
    object_id = parse_object_id(task_id)
    updates = payload.model_dump(exclude_none=True)

    if "title" in updates and isinstance(updates["title"], str):
        updates["title"] = updates["title"].strip()

    updates["updated_at"] = datetime.now(timezone.utc).isoformat()

    updated = await db["tasks"].find_one_and_update(
        {"_id": object_id},
        {"$set": updates},
        return_document=ReturnDocument.AFTER,
    )
    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found.",
        )
    return serialize_doc(updated)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(task_id: str) -> Response:
    db = get_database()
    object_id = parse_object_id(task_id)
    result = await db["tasks"].delete_one({"_id": object_id})
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found.",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
