from fastapi import HTTPException, status
from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase

from app.config import settings

_client: AsyncMongoClient | None = None


async def connect_to_mongo() -> None:
    """Initialize the PyMongo AsyncMongoClient when MONGODB_URI is configured."""
    global _client
    if not settings.mongodb_uri:
        return
    _client = AsyncMongoClient(settings.mongodb_uri)


async def close_mongo_connection() -> None:
    """Close the active AsyncMongoClient cleanly on shutdown."""
    global _client
    if _client is not None:
        await _client.close()
        _client = None


def get_database() -> AsyncDatabase:
    """Return the configured MongoDB database or raise 503 if unconfigured."""
    if _client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database is not configured. Set MONGODB_URI in backend/.env.",
        )
    return _client[settings.mongodb_db_name]
