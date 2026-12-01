from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.models import ActivityLog, Discussion, DiscussionReply, Task, User
from app.schemas.schemas import (
    ActivityLogOut,
    DiscussionCreate,
    DiscussionOut,
    DiscussionReplyCreate,
    DiscussionReplyOut,
)
from app.services.activity import log_activity, resolve_mentions_and_notify
from app.services.serializers import serialize_activity, serialize_discussion

router = APIRouter(prefix="/team", tags=["Team Collaboration"])


@router.get("/members")
def list_team_members(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    users = db.query(User).order_by(User.full_name.asc()).all()
    tasks = db.query(Task).filter(Task.parent_task_id.is_(None)).all()

    members = []
    for u in users:
        assigned = [t for t in tasks if t.assignee_id == u.id]
        completed = sum(1 for t in assigned if t.status == "done")
        active = sum(1 for t in assigned if t.status != "done")
        members.append(
            {
                "id": u.id,
                "email": u.email,
                "full_name": u.full_name,
                "avatar_url": u.avatar_url,
                "job_title": u.job_title,
                "department": u.department,
                "role": u.role,
                "is_active": u.is_active,
                "active_tasks": active,
                "completed_tasks": completed,
                "last_seen_at": u.last_seen_at,
            }
        )
    return members


@router.get("/activity", response_model=List[ActivityLogOut])
def get_activity_feed(
    project_id: Optional[str] = None,
    limit: int = 30,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(ActivityLog).options(joinedload(ActivityLog.actor))
    if project_id:
        query = query.filter(ActivityLog.project_id == project_id)
    logs = query.order_by(ActivityLog.created_at.desc()).limit(min(limit, 100)).all()
    return [serialize_activity(a) for a in logs]


@router.get("/discussions", response_model=List[DiscussionOut])
def list_discussions(
    project_id: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Discussion).options(
        joinedload(Discussion.author),
        joinedload(Discussion.project),
        joinedload(Discussion.replies).joinedload(DiscussionReply.author),
    )
    if project_id:
        query = query.filter(Discussion.project_id == project_id)
    items = query.order_by(Discussion.is_pinned.desc(), Discussion.created_at.desc()).all()
    return [serialize_discussion(d) for d in items]


@router.post("/discussions", response_model=DiscussionOut, status_code=status.HTTP_201_CREATED)
def create_discussion(
    payload: DiscussionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    mentioned = resolve_mentions_and_notify(
        db,
        text=f"{payload.title} {payload.body}",
        author=current_user,
        context_title=payload.title,
        link="/team",
    )
    disc = Discussion(
        project_id=payload.project_id or None,
        author_id=current_user.id,
        title=payload.title.strip(),
        body=payload.body.strip(),
        is_pinned=payload.is_pinned,
        mentions=mentioned,
    )
    db.add(disc)
    db.flush()

    log_activity(
        db,
        actor_id=current_user.id,
        project_id=disc.project_id,
        entity_type="discussion",
        entity_id=disc.id,
        action="created",
        summary=f"{current_user.full_name} started discussion \"{disc.title}\"",
    )
    db.commit()

    loaded = (
        db.query(Discussion)
        .options(
            joinedload(Discussion.author),
            joinedload(Discussion.project),
            joinedload(Discussion.replies).joinedload(DiscussionReply.author),
        )
        .filter(Discussion.id == disc.id)
        .first()
    )
    return serialize_discussion(loaded)


@router.post(
    "/discussions/{discussion_id}/replies",
    response_model=DiscussionReplyOut,
    status_code=status.HTTP_201_CREATED,
)
def reply_discussion(
    discussion_id: str,
    payload: DiscussionReplyCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    disc = db.query(Discussion).filter(Discussion.id == discussion_id).first()
    if not disc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Discussion not found")

    mentioned = resolve_mentions_and_notify(
        db,
        text=payload.body,
        author=current_user,
        context_title=disc.title,
        link="/team",
    )
    reply = DiscussionReply(
        discussion_id=disc.id,
        author_id=current_user.id,
        body=payload.body.strip(),
        mentions=mentioned,
    )
    db.add(reply)
    log_activity(
        db,
        actor_id=current_user.id,
        project_id=disc.project_id,
        entity_type="discussion",
        entity_id=disc.id,
        action="replied",
        summary=f"{current_user.full_name} replied in \"{disc.title}\"",
    )
    db.commit()
    db.refresh(reply)

    return DiscussionReplyOut(
        id=reply.id,
        discussion_id=reply.discussion_id,
        author_id=reply.author_id,
        author_name=current_user.full_name,
        author_avatar=current_user.avatar_url,
        body=reply.body,
        created_at=reply.created_at,
    )
