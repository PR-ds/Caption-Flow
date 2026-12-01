from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.models import Project, Task, TaskComment, User
from app.schemas.schemas import (
    TaskCommentCreate,
    TaskCommentOut,
    TaskCreate,
    TaskMoveRequest,
    TaskOut,
    TaskUpdate,
)
from app.services.activity import (
    create_notification,
    log_activity,
    resolve_mentions_and_notify,
)
from app.services.serializers import serialize_comment, serialize_task

router = APIRouter(prefix="/tasks", tags=["Tasks & Kanban"])


def _recalculate_project_progress(db: Session, project_id: str) -> None:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        return
    top_tasks = (
        db.query(Task)
        .filter(Task.project_id == project_id, Task.parent_task_id.is_(None))
        .all()
    )
    if top_tasks:
        done_count = sum(1 for t in top_tasks if t.status == "done")
        project.progress = round((done_count / len(top_tasks)) * 100)


def _load_task(db: Session, task_id: str) -> Task:
    task = (
        db.query(Task)
        .options(
            joinedload(Task.project),
            joinedload(Task.assignee),
            joinedload(Task.subtasks),
            joinedload(Task.comments).joinedload(TaskComment.author),
        )
        .filter(Task.id == task_id)
        .first()
    )
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return task


@router.get("", response_model=List[TaskOut])
def list_tasks(
    project_id: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    priority: Optional[str] = None,
    assignee_id: Optional[str] = None,
    q: Optional[str] = None,
    include_subtasks: bool = False,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Task).options(
        joinedload(Task.project),
        joinedload(Task.assignee),
        joinedload(Task.subtasks),
        joinedload(Task.comments),
    )
    if not include_subtasks:
        query = query.filter(Task.parent_task_id.is_(None))
    if project_id:
        query = query.filter(Task.project_id == project_id)
    if status_filter:
        query = query.filter(Task.status == status_filter)
    if priority:
        query = query.filter(Task.priority == priority)
    if assignee_id:
        query = query.filter(Task.assignee_id == assignee_id)
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(Task.title.ilike(term) | Task.description.ilike(term))

    tasks = query.order_by(Task.position.asc(), Task.created_at.desc()).all()
    return [serialize_task(t) for t in tasks]


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(Project.id == payload.project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    if payload.parent_task_id:
        parent = db.query(Task).filter(Task.id == payload.parent_task_id).first()
        if not parent:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parent task not found")

    task = Task(
        project_id=payload.project_id,
        parent_task_id=payload.parent_task_id,
        title=payload.title.strip(),
        description=payload.description,
        status=payload.status,
        priority=payload.priority,
        position=payload.position,
        estimated_hours=payload.estimated_hours,
        due_date=payload.due_date,
        assignee_id=payload.assignee_id,
        reporter_id=current_user.id,
        tags=payload.tags or [],
        completed_at=datetime.now(timezone.utc) if payload.status == "done" else None,
    )
    db.add(task)
    db.flush()

    if task.assignee_id and task.assignee_id != current_user.id:
        create_notification(
            db,
            user_id=task.assignee_id,
            notif_type="task_update",
            title=f"Assigned: {task.title}",
            message=f"{current_user.full_name} assigned you a {task.priority} priority task in {project.key}.",
            link=f"/tasks?task={task.id}",
        )

    _recalculate_project_progress(db, project.id)
    log_activity(
        db,
        actor_id=current_user.id,
        project_id=project.id,
        entity_type="task",
        entity_id=task.id,
        action="created",
        summary=f"{current_user.full_name} created task \"{task.title}\"",
    )
    db.commit()
    return serialize_task(_load_task(db, task.id), include_comments=True)


@router.get("/{task_id}", response_model=TaskOut)
def get_task(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return serialize_task(_load_task(db, task_id), include_comments=True)


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(
    task_id: str,
    payload: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = _load_task(db, task_id)
    prev_assignee = task.assignee_id
    prev_status = task.status

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(task, field, value)

    if "status" in updates:
        task.completed_at = datetime.now(timezone.utc) if task.status == "done" else None

    if task.assignee_id and task.assignee_id != prev_assignee and task.assignee_id != current_user.id:
        create_notification(
            db,
            user_id=task.assignee_id,
            notif_type="task_update",
            title=f"Assigned: {task.title}",
            message=f"{current_user.full_name} assigned this task to you.",
            link=f"/tasks?task={task.id}",
        )

    if "status" in updates and task.status != prev_status and task.assignee_id and task.assignee_id != current_user.id:
        create_notification(
            db,
            user_id=task.assignee_id,
            notif_type="task_update",
            title=f"Task moved to {task.status.replace('_', ' ').title()}",
            message=f"\"{task.title}\" was updated by {current_user.full_name}.",
            link=f"/tasks?task={task.id}",
        )

    _recalculate_project_progress(db, task.project_id)
    log_activity(
        db,
        actor_id=current_user.id,
        project_id=task.project_id,
        entity_type="task",
        entity_id=task.id,
        action="updated",
        summary=f"{current_user.full_name} updated task \"{task.title}\"",
    )
    db.commit()
    return serialize_task(_load_task(db, task.id), include_comments=True)


@router.post("/{task_id}/move", response_model=TaskOut)
def move_task(
    task_id: str,
    payload: TaskMoveRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = _load_task(db, task_id)
    old_status = task.status
    task.status = payload.status
    task.position = payload.position
    task.completed_at = datetime.now(timezone.utc) if payload.status == "done" else None

    _recalculate_project_progress(db, task.project_id)
    if old_status != payload.status:
        log_activity(
            db,
            actor_id=current_user.id,
            project_id=task.project_id,
            entity_type="task",
            entity_id=task.id,
            action="moved",
            summary=f"{current_user.full_name} moved \"{task.title}\" to {payload.status.replace('_', ' ')}",
        )
    db.commit()
    return serialize_task(_load_task(db, task.id), include_comments=True)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    project_id = task.project_id
    title = task.title
    db.delete(task)
    db.flush()
    _recalculate_project_progress(db, project_id)
    log_activity(
        db,
        actor_id=current_user.id,
        project_id=project_id,
        entity_type="task",
        entity_id=task_id,
        action="deleted",
        summary=f"{current_user.full_name} deleted task \"{title}\"",
    )
    db.commit()
    return None


@router.post("/{task_id}/comments", response_model=TaskCommentOut, status_code=status.HTTP_201_CREATED)
def add_task_comment(
    task_id: str,
    payload: TaskCommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = _load_task(db, task_id)
    mentioned_ids = resolve_mentions_and_notify(
        db,
        text=payload.content,
        author=current_user,
        context_title=task.title,
        link=f"/tasks?task={task.id}",
    )

    comment = TaskComment(
        task_id=task.id,
        author_id=current_user.id,
        content=payload.content.strip(),
        mentions=mentioned_ids,
    )
    db.add(comment)

    if task.assignee_id and task.assignee_id != current_user.id and task.assignee_id not in mentioned_ids:
        create_notification(
            db,
            user_id=task.assignee_id,
            notif_type="task_update",
            title=f"New comment on {task.title}",
            message=f"{current_user.full_name}: {payload.content[:120]}",
            link=f"/tasks?task={task.id}",
        )

    log_activity(
        db,
        actor_id=current_user.id,
        project_id=task.project_id,
        entity_type="comment",
        entity_id=task.id,
        action="commented",
        summary=f"{current_user.full_name} commented on \"{task.title}\"",
    )
    db.commit()
    db.refresh(comment)
    comment.author = current_user
    return serialize_comment(comment)
