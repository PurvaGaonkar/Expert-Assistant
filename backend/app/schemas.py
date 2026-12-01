from typing import Literal

from pydantic import BaseModel, Field

TaskPriority = Literal["low", "medium", "high"]
TaskStatus = Literal["todo", "in_progress", "done"]
ThemeOption = Literal["light", "dark", "system"]


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    priority: TaskPriority = "medium"
    due_date: str | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    priority: TaskPriority | None = None
    status: TaskStatus | None = None
    due_date: str | None = None


class TaskResponse(BaseModel):
    id: str
    title: str
    priority: TaskPriority
    status: TaskStatus
    due_date: str | None = None
    created_at: str
    updated_at: str


class NoteCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    content: str = ""
    tags: list[str] = Field(default_factory=list)


class NoteUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    content: str | None = None
    tags: list[str] | None = None


class NoteResponse(BaseModel):
    id: str
    title: str
    content: str = ""
    tags: list[str] = Field(default_factory=list)
    created_at: str
    updated_at: str


class EventCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str | None = None
    starts_at: str = Field(..., min_length=1)
    ends_at: str | None = None
    location: str | None = None


class EventResponse(BaseModel):
    id: str
    title: str
    description: str | None = None
    starts_at: str
    ends_at: str | None = None
    location: str | None = None


class WorkspacePreferencesUpdate(BaseModel):
    theme: ThemeOption | None = None
    compact_mode: bool | None = None
    default_task_priority: TaskPriority | None = None
    daily_digest: bool | None = None


class WorkspacePreferencesResponse(BaseModel):
    theme: ThemeOption = "system"
    compact_mode: bool = False
    default_task_priority: TaskPriority = "medium"
    daily_digest: bool = False
