from datetime import date, datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.models.models import (
    ActivityLog,
    Discussion,
    DiscussionReply,
    Document,
    Notification,
    Project,
    ProjectMember,
    SystemSetting,
    Task,
    TaskComment,
    User,
)


def seed_workspace(db: Session) -> None:
    """Populate initial enterprise demo data if the database is empty."""
    if db.query(User).count() > 0:
        return

    settings = get_settings()
    now = datetime.now(timezone.utc)
    today = date.today()

    # 1. Users
    admin = User(
        email="admin@projectflow.ai",
        password_hash=hash_password("ProjectFlow123!"),
        full_name="Alex Rivera",
        job_title="VP of Product & Platform",
        department="Product",
        bio="Overseeing Project Flow architecture, roadmap execution, and AI copilot workflows.",
        role="admin",
        theme_preference="dark",
    )
    maya = User(
        email="maya@projectflow.ai",
        password_hash=hash_password("ProjectFlow123!"),
        full_name="Maya Chen",
        job_title="Staff Frontend Engineer",
        department="Engineering",
        bio="Building fluid Kanban interactions and glassmorphic design systems.",
        role="manager",
        theme_preference="dark",
    )
    liam = User(
        email="liam@projectflow.ai",
        password_hash=hash_password("ProjectFlow123!"),
        full_name="Liam O'Connor",
        job_title="Senior Backend Architect",
        department="Engineering",
        bio="Designing low-latency FastAPI microservices and PostgreSQL telemetry.",
        role="member",
    )
    sofia = User(
        email="sofia@projectflow.ai",
        password_hash=hash_password("ProjectFlow123!"),
        full_name="Sofia Patel",
        job_title="Product Designer",
        department="Design",
        bio="Crafting clean enterprise UX inspired by Linear and Notion.",
        role="member",
    )
    db.add_all([admin, maya, liam, sofia])
    db.flush()

    # 2. Projects
    p1 = Project(
        key="PF-CORE",
        name="Project Flow Core Workspace 2.0",
        description="Next-generation unified workspace combining Kanban boards, real-time docs, and AI planning.",
        status="active",
        priority="urgent",
        progress=60,
        color="#6366f1",
        start_date=today - timedelta(days=21),
        due_date=today + timedelta(days=18),
        owner_id=admin.id,
    )
    p2 = Project(
        key="AI-COPILOT",
        name="AI Workflow & Insights Engine",
        description="Automated project roadmaps, task breakdown recommendations, meeting summaries, and executive reports.",
        status="active",
        priority="high",
        progress=50,
        color="#0ea5e9",
        start_date=today - timedelta(days=14),
        due_date=today + timedelta(days=24),
        owner_id=maya.id,
    )
    p3 = Project(
        key="SEC-AUDIT",
        name="Zero-Trust Auth & Audit Readiness",
        description="Supabase OAuth hardening, role-based admin controls, and activity audit trails.",
        status="planning",
        priority="medium",
        progress=25,
        color="#10b981",
        start_date=today - timedelta(days=5),
        due_date=today + timedelta(days=35),
        owner_id=liam.id,
    )
    db.add_all([p1, p2, p3])
    db.flush()

    for proj, members in [
        (p1, [(admin, "owner"), (maya, "lead"), (liam, "contributor"), (sofia, "designer")]),
        (p2, [(maya, "owner"), (admin, "contributor"), (liam, "contributor")]),
        (p3, [(liam, "owner"), (admin, "reviewer")]),
    ]:
        for usr, pr in members:
            db.add(ProjectMember(project_id=proj.id, user_id=usr.id, project_role=pr))

    # 3. Tasks & Subtasks
    t1 = Task(
        project_id=p1.id,
        title="Ship drag-and-drop Kanban board with optimistic UI",
        description="Support cross-column card movement, instant API persistence, and keyboard shortcuts.",
        status="done",
        priority="high",
        position=0,
        estimated_hours=12,
        due_date=now - timedelta(days=2),
        assignee_id=maya.id,
        reporter_id=admin.id,
        tags=["frontend", "kanban"],
        completed_at=now - timedelta(days=1),
    )
    t2 = Task(
        project_id=p1.id,
        title="Implement Cmd+K global search across projects, tasks & docs",
        description="Unified instant command palette with scope tabs and keyboard navigation.",
        status="in_progress",
        priority="urgent",
        position=0,
        estimated_hours=8,
        due_date=now + timedelta(days=1),
        assignee_id=maya.id,
        reporter_id=admin.id,
        tags=["search", "ux"],
    )
    t3 = Task(
        project_id=p1.id,
        title="Finalize glassmorphic Dark/Light theme tokens",
        description="Ensure WCAG AA contrast across cards, tables, modals, and status pills.",
        status="in_review",
        priority="medium",
        position=0,
        estimated_hours=6,
        due_date=now + timedelta(days=3),
        assignee_id=sofia.id,
        reporter_id=maya.id,
        tags=["design", "tailwind"],
    )
    t4 = Task(
        project_id=p2.id,
        title="Add meeting notes action-item extractor",
        description="Parse raw meeting transcripts into structured decisions and task checklists.",
        status="in_progress",
        priority="high",
        position=1,
        estimated_hours=10,
        due_date=now + timedelta(days=2),
        assignee_id=liam.id,
        reporter_id=maya.id,
        tags=["ai", "nlp"],
    )
    t5 = Task(
        project_id=p2.id,
        title="Build automated executive project status report endpoint",
        description="Aggregate velocity, blockers, and completed milestones per project.",
        status="todo",
        priority="medium",
        position=0,
        estimated_hours=5,
        due_date=now + timedelta(days=5),
        assignee_id=admin.id,
        reporter_id=maya.id,
        tags=["ai", "reporting"],
    )
    t6 = Task(
        project_id=p3.id,
        title="Verify Supabase Google OAuth redirect allowlists",
        description="Test production Vercel and Render callback URLs end-to-end.",
        status="backlog",
        priority="medium",
        position=0,
        estimated_hours=3,
        due_date=now + timedelta(days=10),
        assignee_id=liam.id,
        reporter_id=admin.id,
        tags=["auth", "supabase"],
    )
    db.add_all([t1, t2, t3, t4, t5, t6])
    db.flush()

    # Subtasks for t2
    db.add_all([
        Task(
            project_id=p1.id,
            parent_task_id=t2.id,
            title="Index projects, tasks, and document titles in backend /search",
            status="done",
            priority="high",
            position=0,
            assignee_id=liam.id,
            reporter_id=maya.id,
            completed_at=now - timedelta(hours=12),
        ),
        Task(
            project_id=p1.id,
            parent_task_id=t2.id,
            title="Wire Cmd+K keyboard shortcut listener in AppShell",
            status="in_progress",
            priority="high",
            position=1,
            assignee_id=maya.id,
            reporter_id=maya.id,
        ),
    ])

    db.add(
        TaskComment(
            task_id=t2.id,
            author_id=admin.id,
            content="Looking crisp! @maya please make sure pressing Escape closes the palette cleanly.",
        )
    )

    # 4. Sample Document on disk
    spec_path = settings.UPLOAD_DIR / "seed_architecture_brief.md"
    spec_content = (
        "# Project Flow 2.0 Architecture Brief\n\n"
        "- Zero paywalls: every workspace feature is enabled by default.\n"
        "- Frontend: Next.js App Router + Tailwind CSS.\n"
        "- Backend: FastAPI + PostgreSQL + Supabase Auth.\n"
    )
    spec_path.write_text(spec_content, encoding="utf-8")

    notes_path = settings.UPLOAD_DIR / "seed_sprint_sync_notes.txt"
    notes_content = (
        "Sprint 14 Sync Notes\n"
        "- Maya completed the Kanban drag-and-drop board.\n"
        "- Liam is finalizing the AI meeting notes summarizer.\n"
        "- Action: Sofia to review dark mode glassmorphism contrast by Thursday.\n"
    )
    notes_path.write_text(notes_content, encoding="utf-8")

    db.add_all([
        Document(
            project_id=p1.id,
            uploader_id=admin.id,
            title="Project Flow 2.0 Architecture Brief",
            file_name="architecture_brief.md",
            mime_type="text/markdown",
            file_size=len(spec_content.encode("utf-8")),
            storage_path=str(spec_path),
            folder="Specs",
            summary="Core technical blueprint covering Next.js, FastAPI, PostgreSQL, and Supabase Auth.",
            tags=["architecture", "spec"],
        ),
        Document(
            project_id=p2.id,
            uploader_id=maya.id,
            title="Sprint 14 Engineering Sync Notes",
            file_name="sprint_sync_notes.txt",
            mime_type="text/plain",
            file_size=len(notes_content.encode("utf-8")),
            storage_path=str(notes_path),
            folder="Meeting Notes",
            summary="Weekly engineering alignment and design review action items.",
            tags=["meeting-notes", "sprint"],
        ),
    ])

    # 5. Discussions
    d1 = Discussion(
        project_id=p1.id,
        author_id=admin.id,
        title="Welcome to Project Flow 2.0 — Q4 Delivery Priorities",
        body="All workspace features—including AI Copilot, Document Center, and Admin Oversight—are unlocked for the whole team. Drop blockers here or tag teammates with @name.",
        is_pinned=True,
    )
    db.add(d1)
    db.flush()
    db.add(
        DiscussionReply(
            discussion_id=d1.id,
            author_id=maya.id,
            body="Kanban board and Cmd+K search are live for testing! Let us know any UX polish requests.",
        )
    )

    # 6. Activity & Notifications
    db.add_all([
        ActivityLog(
            actor_id=maya.id,
            project_id=p1.id,
            entity_type="task",
            entity_id=t1.id,
            action="completed",
            summary="Maya Chen completed \"Ship drag-and-drop Kanban board with optimistic UI\"",
        ),
        ActivityLog(
            actor_id=admin.id,
            project_id=p1.id,
            entity_type="document",
            action="uploaded",
            summary="Alex Rivera uploaded document \"Project Flow 2.0 Architecture Brief\"",
        ),
        ActivityLog(
            actor_id=liam.id,
            project_id=p2.id,
            entity_type="task",
            entity_id=t4.id,
            action="updated",
            summary="Liam O'Connor started \"Add meeting notes action-item extractor\"",
        ),
    ])

    db.add_all([
        Notification(
            user_id=admin.id,
            type="deadline",
            title="Upcoming Deadline: Cmd+K Global Search",
            message="Task \"Implement Cmd+K global search\" is due within 24 hours.",
            link="/tasks",
        ),
        Notification(
            user_id=admin.id,
            type="project_activity",
            title="Kanban Board Milestone Completed",
            message="Maya Chen marked \"Ship drag-and-drop Kanban board\" as Done.",
            link="/projects",
        ),
    ])

    # 7. System Settings
    db.add_all([
        SystemSetting(
            key="workspace_name",
            value="Project Flow Enterprise",
            description="Organization workspace title displayed across the shell",
        ),
        SystemSetting(
            key="ai_assistant_enabled",
            value=True,
            description="Enable AI planning, task breakdown, meeting notes, and reporting",
        ),
        SystemSetting(
            key="allow_public_registration",
            value=True,
            description="Allow new users to create accounts via /register",
        ),
        SystemSetting(
            key="default_task_view",
            value="kanban",
            description="Default layout on Tasks page (kanban or list)",
        ),
        SystemSetting(
            key="max_upload_mb",
            value=50,
            description="Maximum document upload size in MB",
        ),
    ])

    db.commit()
