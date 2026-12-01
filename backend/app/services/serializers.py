from typing import List

from sqlalchemy.orm import Session

from app.models.models import (
    ActivityLog,
    Discussion,
    Document,
    Project,
    Task,
    TaskComment,
)
from app.schemas.schemas import (
    ActivityLogOut,
    DiscussionOut,
    DiscussionReplyOut,
    DocumentOut,
    ProjectMemberOut,
    ProjectOut,
    SubtaskOut,
    TaskCommentOut,
    TaskOut,
)


def serialize_project(db: Session, project: Project) -> ProjectOut:
    top_tasks = [t for t in project.tasks if t.parent_task_id is None]
    completed = sum(1 for t in top_tasks if t.status == "done")
    members: List[ProjectMemberOut] = []
    for pm in project.members:
        if pm.user:
            members.append(
                ProjectMemberOut(
                    user_id=pm.user.id,
                    full_name=pm.user.full_name,
                    email=pm.user.email,
                    avatar_url=pm.user.avatar_url,
                    job_title=pm.user.job_title,
                    project_role=pm.project_role,
                )
            )
    return ProjectOut(
        id=project.id,
        key=project.key,
        name=project.name,
        description=project.description,
        status=project.status,
        priority=project.priority,
        progress=project.progress,
        color=project.color,
        start_date=project.start_date,
        due_date=project.due_date,
        owner_id=project.owner_id,
        owner_name=project.owner.full_name if project.owner else None,
        task_count=len(top_tasks),
        completed_task_count=completed,
        members=members,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


def serialize_comment(c: TaskComment) -> TaskCommentOut:
    return TaskCommentOut(
        id=c.id,
        task_id=c.task_id,
        author_id=c.author_id,
        author_name=c.author.full_name if c.author else "Workspace Member",
        author_avatar=c.author.avatar_url if c.author else None,
        content=c.content,
        created_at=c.created_at,
    )


def serialize_task(task: Task, include_comments: bool = False) -> TaskOut:
    subtasks = [
        SubtaskOut(
            id=st.id,
            title=st.title,
            status=st.status,
            priority=st.priority,
            assignee_id=st.assignee_id,
            due_date=st.due_date,
        )
        for st in sorted(task.subtasks or [], key=lambda x: x.position)
    ]
    sorted_comments = sorted(task.comments or [], key=lambda x: x.created_at)
    return TaskOut(
        id=task.id,
        project_id=task.project_id,
        project_name=task.project.name if task.project else None,
        project_key=task.project.key if task.project else None,
        parent_task_id=task.parent_task_id,
        title=task.title,
        description=task.description,
        status=task.status,
        priority=task.priority,
        position=task.position,
        estimated_hours=task.estimated_hours,
        due_date=task.due_date,
        assignee_id=task.assignee_id,
        assignee_name=task.assignee.full_name if task.assignee else None,
        assignee_avatar=task.assignee.avatar_url if task.assignee else None,
        reporter_id=task.reporter_id,
        tags=task.tags or [],
        subtasks=subtasks,
        comment_count=len(sorted_comments),
        comments=[serialize_comment(c) for c in sorted_comments] if include_comments else [],
        completed_at=task.completed_at,
        created_at=task.created_at,
        updated_at=task.updated_at,
    )


def serialize_document(doc: Document) -> DocumentOut:
    return DocumentOut(
        id=doc.id,
        project_id=doc.project_id,
        project_name=doc.project.name if doc.project else None,
        uploader_id=doc.uploader_id,
        uploader_name=doc.uploader.full_name if doc.uploader else None,
        title=doc.title,
        file_name=doc.file_name,
        mime_type=doc.mime_type,
        file_size=doc.file_size,
        folder=doc.folder,
        summary=doc.summary,
        tags=doc.tags or [],
        created_at=doc.created_at,
    )


def serialize_discussion(d: Discussion) -> DiscussionOut:
    replies = [
        DiscussionReplyOut(
            id=r.id,
            discussion_id=r.discussion_id,
            author_id=r.author_id,
            author_name=r.author.full_name if r.author else "Member",
            author_avatar=r.author.avatar_url if r.author else None,
            body=r.body,
            created_at=r.created_at,
        )
        for r in sorted(d.replies or [], key=lambda x: x.created_at)
    ]
    return DiscussionOut(
        id=d.id,
        project_id=d.project_id,
        project_name=d.project.name if d.project else None,
        author_id=d.author_id,
        author_name=d.author.full_name if d.author else "Member",
        author_avatar=d.author.avatar_url if d.author else None,
        title=d.title,
        body=d.body,
        is_pinned=d.is_pinned,
        replies=replies,
        created_at=d.created_at,
    )


def serialize_activity(a: ActivityLog) -> ActivityLogOut:
    return ActivityLogOut(
        id=a.id,
        actor_id=a.actor_id,
        actor_name=a.actor.full_name if a.actor else "System",
        actor_avatar=a.actor.avatar_url if a.actor else None,
        project_id=a.project_id,
        entity_type=a.entity_type,
        entity_id=a.entity_id,
        action=a.action,
        summary=a.summary,
        created_at=a.created_at,
    )
