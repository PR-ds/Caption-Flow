from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.models import Document, Project, ProjectMember, Task, User
from app.services.serializers import serialize_document, serialize_project, serialize_task

router = APIRouter(prefix="/search", tags=["Global Search"])


@router.get("")
def global_search(
    q: str = Query(..., min_length=1, max_length=120),
    scope: Literal["all", "projects", "tasks", "documents"] = "all",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    term = f"%{q.strip()}%"

    projects = []
    tasks = []
    documents = []

    if scope in ("all", "projects"):
        matched_projects = (
            db.query(Project)
            .options(
                joinedload(Project.owner),
                joinedload(Project.members).joinedload(ProjectMember.user),
                joinedload(Project.tasks),
            )
            .filter(
                Project.name.ilike(term)
                | Project.key.ilike(term)
                | Project.description.ilike(term)
            )
            .limit(10)
            .all()
        )
        projects = [serialize_project(db, p) for p in matched_projects]

    if scope in ("all", "tasks"):
        matched_tasks = (
            db.query(Task)
            .options(
                joinedload(Task.project),
                joinedload(Task.assignee),
                joinedload(Task.subtasks),
                joinedload(Task.comments),
            )
            .filter(Task.title.ilike(term) | Task.description.ilike(term))
            .limit(15)
            .all()
        )
        tasks = [serialize_task(t) for t in matched_tasks]

    if scope in ("all", "documents"):
        matched_docs = (
            db.query(Document)
            .options(joinedload(Document.project), joinedload(Document.uploader))
            .filter(
                Document.title.ilike(term)
                | Document.file_name.ilike(term)
                | Document.folder.ilike(term)
                | Document.summary.ilike(term)
            )
            .limit(10)
            .all()
        )
        documents = [serialize_document(d) for d in matched_docs]

    return {
        "query": q,
        "scope": scope,
        "projects": projects,
        "tasks": tasks,
        "documents": documents,
        "total_results": len(projects) + len(tasks) + len(documents),
    }
