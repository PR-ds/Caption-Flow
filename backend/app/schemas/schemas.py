from datetime import date, datetime
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field

UserRole = Literal["admin", "manager", "member"]
ProjectStatus = Literal["planning", "active", "on_hold", "completed", "archived"]
PriorityLevel = Literal["low", "medium", "high", "urgent"]
TaskStatus = Literal["backlog", "todo", "in_progress", "in_review", "done"]
NotificationType = Literal["deadline", "task_update", "project_activity", "mention", "system"]


class UserPublic(BaseModel):
    id: str
    email: str
    full_name: str
    avatar_url: Optional[str] = None
    job_title: str = "Product Contributor"
    department: str = "Engineering"
    bio: Optional[str] = None
    role: str = "member"
    is_active: bool = True
    theme_preference: str = "system"
    timezone: str = "UTC"
    created_at: datetime

    class Config:
        from_attributes = True


class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=150)
    job_title: Optional[str] = "Product Contributor"
    department: Optional[str] = "Engineering"


class LoginRequest(BaseModel):
    email: str
    password: str


class GoogleAuthRequest(BaseModel):
    email: str
    full_name: str
    avatar_url: Optional[str] = None
    supabase_uid: Optional[str] = None


class ForgotPasswordRequest(BaseModel):
    email: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=150)
    job_title: Optional[str] = Field(None, max_length=120)
    department: Optional[str] = Field(None, max_length=120)
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    theme_preference: Optional[Literal["light", "dark", "system"]] = None
    timezone: Optional[str] = Field(None, max_length=64)


class ProjectCreate(BaseModel):
    key: Optional[str] = Field(None, max_length=16)
    name: str = Field(..., min_length=2, max_length=180)
    description: Optional[str] = None
    status: ProjectStatus = "active"
    priority: PriorityLevel = "medium"
    progress: int = Field(0, ge=0, le=100)
    color: str = "#6366f1"
    start_date: Optional[date] = None
    due_date: Optional[date] = None
    member_ids: List[str] = Field(default_factory=list)


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=180)
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    priority: Optional[PriorityLevel] = None
    progress: Optional[int] = Field(None, ge=0, le=100)
    color: Optional[str] = None
    start_date: Optional[date] = None
    due_date: Optional[date] = None
    member_ids: Optional[List[str]] = None


class ProjectMemberOut(BaseModel):
    user_id: str
    full_name: str
    email: str
    avatar_url: Optional[str] = None
    job_title: str
    project_role: str


class ProjectOut(BaseModel):
    id: str
    key: str
    name: str
    description: Optional[str] = None
    status: str
    priority: str
    progress: int
    color: str
    start_date: Optional[date] = None
    due_date: Optional[date] = None
    owner_id: str
    owner_name: Optional[str] = None
    task_count: int = 0
    completed_task_count: int = 0
    members: List[ProjectMemberOut] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class TaskCommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=4000)


class TaskCommentOut(BaseModel):
    id: str
    task_id: str
    author_id: str
    author_name: str
    author_avatar: Optional[str] = None
    content: str
    created_at: datetime


class TaskCreate(BaseModel):
    project_id: str
    parent_task_id: Optional[str] = None
    title: str = Field(..., min_length=1, max_length=250)
    description: Optional[str] = None
    status: TaskStatus = "todo"
    priority: PriorityLevel = "medium"
    position: int = 0
    estimated_hours: Optional[float] = Field(None, ge=0, le=1000)
    due_date: Optional[datetime] = None
    assignee_id: Optional[str] = None
    tags: List[str] = Field(default_factory=list)


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=250)
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    priority: Optional[PriorityLevel] = None
    position: Optional[int] = None
    estimated_hours: Optional[float] = Field(None, ge=0, le=1000)
    due_date: Optional[datetime] = None
    assignee_id: Optional[str] = None
    tags: Optional[List[str]] = None


class TaskMoveRequest(BaseModel):
    status: TaskStatus
    position: int = 0


class SubtaskOut(BaseModel):
    id: str
    title: str
    status: str
    priority: str
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None


class TaskOut(BaseModel):
    id: str
    project_id: str
    project_name: Optional[str] = None
    project_key: Optional[str] = None
    parent_task_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    status: str
    priority: str
    position: int
    estimated_hours: Optional[float] = None
    due_date: Optional[datetime] = None
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    assignee_avatar: Optional[str] = None
    reporter_id: str
    tags: List[str] = Field(default_factory=list)
    subtasks: List[SubtaskOut] = Field(default_factory=list)
    comment_count: int = 0
    comments: List[TaskCommentOut] = Field(default_factory=list)
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AIProjectPlanRequest(BaseModel):
    project_name: str = Field(..., min_length=2, max_length=180)
    goal: str = Field(..., min_length=5, max_length=4000)
    timeline_weeks: int = Field(6, ge=1, le=52)
    team_size: int = Field(4, ge=1, le=50)
    project_id: Optional[str] = None


class AITaskBreakdownRequest(BaseModel):
    objective: str = Field(..., min_length=4, max_length=4000)
    project_id: Optional[str] = None
    context: Optional[str] = None


class AISummarizeNotesRequest(BaseModel):
    notes: str = Field(..., min_length=10, max_length=20000)
    project_id: Optional[str] = None


class AIProductivityRequest(BaseModel):
    project_id: Optional[str] = None
    focus_area: Optional[str] = "overall"


class AIProjectReportRequest(BaseModel):
    project_id: str
    audience: Literal["executive", "engineering", "stakeholder"] = "executive"


class AIResponse(BaseModel):
    id: str
    feature: str
    content: str
    structured: Dict[str, Any] = Field(default_factory=dict)
    provider: str
    created_at: datetime


class DocumentOut(BaseModel):
    id: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    uploader_id: str
    uploader_name: Optional[str] = None
    title: str
    file_name: str
    mime_type: str
    file_size: int
    folder: str
    summary: Optional[str] = None
    tags: List[str] = Field(default_factory=list)
    created_at: datetime


class DiscussionCreate(BaseModel):
    project_id: Optional[str] = None
    title: str = Field(..., min_length=2, max_length=220)
    body: str = Field(..., min_length=2, max_length=8000)
    is_pinned: bool = False


class DiscussionReplyCreate(BaseModel):
    body: str = Field(..., min_length=1, max_length=4000)


class DiscussionReplyOut(BaseModel):
    id: str
    discussion_id: str
    author_id: str
    author_name: str
    author_avatar: Optional[str] = None
    body: str
    created_at: datetime


class DiscussionOut(BaseModel):
    id: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    author_id: str
    author_name: str
    author_avatar: Optional[str] = None
    title: str
    body: str
    is_pinned: bool
    replies: List[DiscussionReplyOut] = Field(default_factory=list)
    created_at: datetime


class ActivityLogOut(BaseModel):
    id: str
    actor_id: Optional[str] = None
    actor_name: str = "System"
    actor_avatar: Optional[str] = None
    project_id: Optional[str] = None
    entity_type: str
    entity_id: Optional[str] = None
    action: str
    summary: str
    created_at: datetime


class NotificationOut(BaseModel):
    id: str
    user_id: str
    type: str
    title: str
    message: str
    link: Optional[str] = None
    is_read: bool
    created_at: datetime


class AdminUserUpdate(BaseModel):
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None
    job_title: Optional[str] = None
    department: Optional[str] = None


class SystemSettingsUpdate(BaseModel):
    settings: Dict[str, Any]
