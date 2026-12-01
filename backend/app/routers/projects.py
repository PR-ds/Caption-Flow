import re
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.models import Project, ProjectMember, User
from app.schemas.schemas import ProjectCreate, ProjectOut, ProjectUpdate
from app.services.activity import create_notification, log_activity
from app.services.serializers import serialize_project

router = APIRouter(prefix="/projects", tags=["Projects"])


def _generate_project_key(db: Session, name: str, explicit_key: Optional[str]) -> str:
    if explicit_key:
        candidate = re.sub(r"[^A-Z0-9-]", "", explicit_key.upper())[:12] or "PRJ"
    else:
        words = [w for w in re.split(r"\s+", name.strip()) if w]
        prefix = "".join(w[0] for w in words[:4]).upper()
        candidate = re.sub(r"[^A-Z0-9]", "", prefix) or "PRJ"

    base = candidate
    suffix = 1
    while db.query(Project).filter(Project.key == candidate).first():
        candidate = f"{base[:10]}{suffix}"
        suffix += 1
    return candidate


def _load_project(db: Session, project_id: str) -> Project:
    project = (
        db.query(Project)
        .options(
            joinedload(Project.owner),
            joinedload(Project.members).joinedload(ProjectMember.user),
            joinedload(Project.tasks),
        )
        .filter(Project.id == project_id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return project


@router.get("", response_model=List[ProjectOut])
def list_projects(
    status_filter: Optional[str] = Query(None, alias="status"),
    priority: Optional[str] = None,
    q: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Project).options(
        joinedload(Project.owner),
        joinedload(Project.members).joinedload(ProjectMember.user),
        joinedload(Project.tasks),
    )
    if status_filter:
        query = query.filter(Project.status == status_filter)
    if priority:
        query = query.filter(Project.priority == priority)
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(Project.name.ilike(term) | Project.description.ilike(term) | Project.key.ilike(term))

    projects = query.order_by(Project.updated_at.desc()).all()
    return [serialize_project(db, p) for p in projects]


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    key = _generate_project_key(db, payload.name, payload.key)
    project = Project(
        key=key,
        name=payload.name.strip(),
        description=payload.description,
        status=payload.status,
        priority=payload.priority,
        progress=payload.progress,
        color=payload.color,
        start_date=payload.start_date,
        due_date=payload.due_date,
        owner_id=current_user.id,
    )
    db.add(project)
    db.flush()

    member_ids = set(payload.member_ids or [])
    member_ids.add(current_user.id)
    for uid in member_ids:
        user_exists = db.query(User).filter(User.id == uid).first()
        if user_exists:
            role_label = "owner" if uid == current_user.id else "contributor"
            db.add(ProjectMember(project_id=project.id, user_id=uid, project_role=role_label))
            if uid != current_user.id:
                create_notification(
                    db,
                    user_id=uid,
                    notif_type="project_activity",
                    title=f"Added to {project.name}",
                    message=f"{current_user.full_name} assigned you to project {project.key}.",
                    link=f"/projects?highlight={project.id}",
                )

    log_activity(
        db,
        actor_id=current_user.id,
        project_id=project.id,
        entity_type="project",
        entity_id=project.id,
        action="created",
        summary=f"{current_user.full_name} created project {project.name} ({project.key})",
    )
    db.commit()
    return serialize_project(db, _load_project(db, project.id))


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return serialize_project(db, _load_project(db, project_id))


@router.patch("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: str,
    payload: ProjectUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _load_project(db, project_id)
    updates = payload.model_dump(exclude_unset=True)
    member_ids = updates.pop("member_ids", None)

    for field, value in updates.items():
        setattr(project, field, value)

    if member_ids is not None:
        db.query(ProjectMember).filter(ProjectMember.project_id == project.id).delete()
        desired = set(member_ids)
        desired.add(project.owner_id)
        for uid in desired:
            if db.query(User).filter(User.id == uid).first():
                db.add(
                    ProjectMember(
                        project_id=project.id,
                        user_id=uid,
                        project_role="owner" if uid == project.owner_id else "contributor",
                    )
                )

    log_activity(
        db,
        actor_id=current_user.id,
        project_id=project.id,
        entity_type="project",
        entity_id=project.id,
        action="updated",
        summary=f"{current_user.full_name} updated project {project.name}",
    )
    db.commit()
    return serialize_project(db, _load_project(db, project.id))


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    project_name = project.name
    db.delete(project)
    log_activity(
        db,
        actor_id=current_user.id,
        entity_type="project",
        entity_id=project_id,
        action="deleted",
        summary=f"{current_user.full_name} deleted project {project_name}",
    )
    db.commit()
    return None
