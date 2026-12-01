import re
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.models.models import ActivityLog, Notification, User

MENTION_PATTERN = re.compile(r"@([a-zA-Z0-9._-]+)")


def log_activity(
    db: Session,
    actor_id: Optional[str],
    entity_type: str,
    action: str,
    summary: str,
    project_id: Optional[str] = None,
    entity_id: Optional[str] = None,
    meta: Optional[Dict[str, Any]] = None,
) -> ActivityLog:
    """Record an audit activity entry in the workspace feed."""
    entry = ActivityLog(
        actor_id=actor_id,
        project_id=project_id,
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        summary=summary,
        meta=meta or {},
    )
    db.add(entry)
    return entry


def create_notification(
    db: Session,
    user_id: str,
    notif_type: str,
    title: str,
    message: str,
    link: Optional[str] = None,
) -> Notification:
    """Create an in-app notification for a target user."""
    notif = Notification(
        user_id=user_id,
        type=notif_type,
        title=title,
        message=message,
        link=link,
    )
    db.add(notif)
    return notif


def resolve_mentions_and_notify(
    db: Session,
    text: str,
    author: User,
    context_title: str,
    link: str,
) -> List[str]:
    """Find @mentions matching user email prefixes or names and notify mentioned users."""
    tokens = {t.lower() for t in MENTION_PATTERN.findall(text or "")}
    if not tokens:
        return []

    users = db.query(User).filter(User.is_active == True).all()  # noqa: E712
    mentioned_ids: List[str] = []
    for user in users:
        if user.id == author.id:
            continue
        email_handle = user.email.split("@")[0].lower()
        compact_name = user.full_name.replace(" ", "").lower()
        first_name = user.full_name.split(" ")[0].lower()
        if tokens & {email_handle, compact_name, first_name}:
            mentioned_ids.append(user.id)
            create_notification(
                db,
                user_id=user.id,
                notif_type="mention",
                title=f"{author.full_name} mentioned you",
                message=f"In \"{context_title}\": {text[:140]}",
                link=link,
            )
    return mentioned_ids
