from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.deps import require_admin
from app.models.models import (
    AIGeneration,
    ActivityLog,
    Document,
    Project,
    SystemSetting,
    Task,
    User,
)
from app.schemas.schemas import (
    ActivityLogOut,
    AdminUserUpdate,
    SystemSettingsUpdate,
    UserPublic,
)
from app.services.activity import log_activity
from app.services.serializers import serialize_activity

router = APIRouter(prefix="/admin", tags=["Admin Panel"])


@router.get("/overview")
def admin_overview(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    total_users = db.query(User).count()
    active_users = db.query(User).filter(User.is_active == True).count()  # noqa: E712
    total_projects = db.query(Project).count()
    total_tasks = db.query(Task).filter(Task.parent_task_id.is_(None)).count()
    total_documents = db.query(Document).count()
    storage_bytes = db.query(func.coalesce(func.sum(Document.file_size), 0)).scalar() or 0
    ai_runs = db.query(AIGeneration).count()

    return {
        "total_users": total_users,
        "active_users": active_users,
        "total_projects": total_projects,
        "total_tasks": total_tasks,
        "total_documents": total_documents,
        "storage_bytes": int(storage_bytes),
        "ai_generations_count": ai_runs,
    }


@router.get("/users", response_model=List[UserPublic])
def admin_list_users(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [UserPublic.model_validate(u) for u in users]


@router.patch("/users/{user_id}", response_model=UserPublic)
def admin_update_user(
    user_id: str,
    payload: AdminUserUpdate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    updates = payload.model_dump(exclude_unset=True)
    if user.id == admin_user.id and updates.get("is_active") is False:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot deactivate your own admin account",
        )
    for field, value in updates.items():
        setattr(user, field, value)

    log_activity(
        db,
        actor_id=admin_user.id,
        entity_type="user",
        entity_id=user.id,
        action="admin_updated",
        summary=f"Admin {admin_user.full_name} updated account settings for {user.full_name}",
    )
    db.commit()
    db.refresh(user)
    return UserPublic.model_validate(user)


@router.get("/activity", response_model=List[ActivityLogOut])
def admin_activity(
    limit: int = 50,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    logs = (
        db.query(ActivityLog)
        .options(joinedload(ActivityLog.actor))
        .order_by(ActivityLog.created_at.desc())
        .limit(min(limit, 200))
        .all()
    )
    return [serialize_activity(a) for a in logs]


@router.get("/settings")
def get_system_settings(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    rows = db.query(SystemSetting).order_by(SystemSetting.key.asc()).all()
    return {
        row.key: {"value": row.value, "description": row.description, "updated_at": row.updated_at}
        for row in rows
    }


@router.patch("/settings")
def update_system_settings(
    payload: SystemSettingsUpdate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    for key, val in payload.settings.items():
        row = db.query(SystemSetting).filter(SystemSetting.key == key).first()
        if row:
            row.value = val
            row.updated_by = admin_user.id
        else:
            db.add(SystemSetting(key=key, value=val, updated_by=admin_user.id))

    log_activity(
        db,
        actor_id=admin_user.id,
        entity_type="system",
        action="settings_updated",
        summary=f"Admin {admin_user.full_name} updated system settings",
    )
    db.commit()
    return get_system_settings(admin_user=admin_user, db=db)
