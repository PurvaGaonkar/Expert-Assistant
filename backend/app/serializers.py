from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status


def parse_object_id(raw_id: str) -> ObjectId:
    """Validate and convert a string ID into a BSON ObjectId."""
    if not ObjectId.is_valid(raw_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid resource ID format.",
        )
    return ObjectId(raw_id)


def serialize_doc(document: dict[str, Any]) -> dict[str, Any]:
    """Convert a MongoDB document's _id field into a string id."""
    serialized = dict(document)
    object_id = serialized.pop("_id", None)
    if object_id is not None:
        serialized["id"] = str(object_id)
    return serialized
