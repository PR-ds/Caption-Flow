from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.models import Notification, Task, User
from app.schemas.schemas import NotificationOut
from app.services.activity import create_notification

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("")
def list_notifications(
    unread_only: bool = False,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Notification).filter(Notification.user_id == current_user.id)
    if unread_only:
        query = query.filter(Notification.is_read == False)  # noqa: E712
    items = query.order_by(Notification.created_at.desc()).limit(50).all()
    unread_count = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id, Notification.is_read == False)  # noqa: E712
        .count()
    )
    return {
        "unread_count": unread_count,
        "notifications": [
            NotificationOut(
                id=n.id,
                user_id=n.user_id,
                type=n.type,
                title=n.title,
                message=n.message,
                link=n.link,
                is_read=n.is_read,
                created_at=n.created_at,
            )
            for n in items
        ],
    }


@router.patch("/{notification_id}/read", response_model=NotificationOut)
def mark_notification_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notif = (
        db.query(Notification)
        .filter(Notification.id == notification_id, Notification.user_id == current_user.id)
        .first()
    )
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return NotificationOut(
        id=notif.id,
        user_id=notif.user_id,
        type=notif.type,
        title=notif.title,
        message=notif.message,
        link=notif.link,
        is_read=notif.is_read,
        created_at=notif.created_at,
    )


@router.post("/read-all")
def mark_all_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(Notification).filter(
        Notification.user_id == current_user.id, Notification.is_read == False  # noqa: E712
    ).update({"is_read": True})
    db.commit()
    return {"status": "ok"}


@router.post("/check-deadlines")
def check_upcoming_deadlines(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Scan tasks due within 48 hours and generate deadline reminder notifications."""
    now = datetime.now(timezone.utc)
    cutoff = now + timedelta(hours=48)
    tasks = (
        db.query(Task)
        .filter(Task.assignee_id == current_user.id, Task.status != "done", Task.due_date.isnot(None))
        .all()
    )
    created = 0
    for task in tasks:
        due = task.due_date if task.due_date.tzinfo else task.due_date.replace(tzinfo=timezone.utc)
        if due <= cutoff:
            title = f"Deadline Reminder: {task.title}"
            exists = (
                db.query(Notification)
                .filter(
                    Notification.user_id == current_user.id,
                    Notification.type == "deadline",
                    Notification.title == title,
                )
                .first()
            )
            if not exists:
                create_notification(
                    db,
                    user_id=current_user.id,
                    notif_type="deadline",
                    title=title,
                    message=f"Task \"{task.title}\" is due on {due.strftime('%b %d, %Y %H:%M UTC')}.",
                    link=f"/tasks?task={task.id}",
                )
                created += 1
    db.commit()
    return {"reminders_created": created}
