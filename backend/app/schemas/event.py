from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class EventCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=160)
    description: Optional[str] = Field(default=None, max_length=1000)
    starts_at: str = Field(..., min_length=1)
    ends_at: Optional[str] = None
    location: Optional[str] = Field(default=None, max_length=160)


class EventUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=160)
    description: Optional[str] = Field(default=None, max_length=1000)
    starts_at: Optional[str] = Field(default=None, min_length=1)
    ends_at: Optional[str] = None
    location: Optional[str] = Field(default=None, max_length=160)


class EventOut(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    starts_at: str
    ends_at: Optional[str] = None
    location: Optional[str] = None
    owner_id: str
    created_at: datetime
    updated_at: datetime
