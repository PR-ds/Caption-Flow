from datetime import datetime, timedelta, timezone
from typing import Dict, List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.models import ActivityLog, Document, Project, ProjectMember, Task, User
from app.services.serializers import serialize_activity, serialize_project, serialize_task

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/overview")
def get_dashboard_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    projects = (
        db.query(Project)
        .options(
            joinedload(Project.owner),
            joinedload(Project.members).joinedload(ProjectMember.user),
            joinedload(Project.tasks),
        )
        .order_by(Project.updated_at.desc())
        .all()
    )
    tasks = (
        db.query(Task)
        .options(
            joinedload(Task.project),
            joinedload(Task.assignee),
            joinedload(Task.subtasks),
            joinedload(Task.comments),
        )
        .filter(Task.parent_task_id.is_(None))
        .all()
    )
    activities = (
        db.query(ActivityLog)
        .options(joinedload(ActivityLog.actor))
        .order_by(ActivityLog.created_at.desc())
        .limit(12)
        .all()
    )
    doc_count = db.query(Document).count()

    now = datetime.now(timezone.utc)
    next_7_days = now + timedelta(days=7)

    status_counts: Dict[str, int] = {
        "backlog": 0,
        "todo": 0,
        "in_progress": 0,
        "in_review": 0,
        "done": 0,
    }
    priority_counts: Dict[str, int] = {"low": 0, "medium": 0, "high": 0, "urgent": 0}
    upcoming_deadlines: List[Task] = []
    overdue_count = 0

    for task in tasks:
        if task.status in status_counts:
            status_counts[task.status] += 1
        if task.priority in priority_counts:
            priority_counts[task.priority] += 1
        if task.due_date and task.status != "done":
            due = task.due_date if task.due_date.tzinfo else task.due_date.replace(tzinfo=timezone.utc)
            if due < now:
                overdue_count += 1
            elif due <= next_7_days:
                upcoming_deadlines.append(task)

    upcoming_deadlines.sort(key=lambda t: t.due_date or now)
    active_projects = [p for p in projects if p.status in ("active", "planning")]
    total_tasks = len(tasks)
    completed_tasks = status_counts["done"]
    velocity_pct = round((completed_tasks / total_tasks) * 100) if total_tasks else 0

    return {
        "metrics": {
            "active_projects": len(active_projects),
            "total_projects": len(projects),
            "total_tasks": total_tasks,
            "completed_tasks": completed_tasks,
            "overdue_tasks": overdue_count,
            "upcoming_deadlines_count": len(upcoming_deadlines),
            "velocity_percent": velocity_pct,
            "total_documents": doc_count,
        },
        "task_status_breakdown": [
            {"status": k, "count": v} for k, v in status_counts.items()
        ],
        "priority_breakdown": [
            {"priority": k, "count": v} for k, v in priority_counts.items()
        ],
        "active_projects": [serialize_project(db, p) for p in active_projects[:6]],
        "upcoming_deadlines": [serialize_task(t) for t in upcoming_deadlines[:6]],
        "recent_activity": [serialize_activity(a) for a in activities],
    }
