import re
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

import httpx
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.models import AIGeneration, Project, Task, User


def _call_llm_if_configured(system_prompt: str, user_prompt: str) -> Tuple[Optional[str], str]:
    """Call Gemini or OpenAI if API keys are configured; otherwise return None for deterministic fallback."""
    settings = get_settings()

    if settings.GEMINI_API_KEY:
        try:
            from google import genai  # type: ignore

            client = genai.Client(api_key=settings.GEMINI_API_KEY)
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=f"{system_prompt}\n\n{user_prompt}",
            )
            if response and getattr(response, "text", None):
                return response.text.strip(), "gemini-2.5-flash"
        except Exception:
            pass

    if settings.OPENAI_API_KEY:
        try:
            with httpx.Client(timeout=20.0) as client:
                res = client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                    json={
                        "model": "gpt-4o-mini",
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.4,
                    },
                )
                if res.status_code == 200:
                    data = res.json()
                    content = data["choices"][0]["message"]["content"]
                    return content.strip(), "openai-gpt-4o-mini"
        except Exception:
            pass

    return None, "projectflow-local-copilot"


def generate_project_plan(
    db: Session,
    user: User,
    project_name: str,
    goal: str,
    timeline_weeks: int,
    team_size: int,
    project_id: Optional[str] = None,
) -> AIGeneration:
    system_prompt = (
        "You are Project Flow AI Copilot, an enterprise technical program manager. "
        "Return a crisp markdown project plan with phases, milestones, risks, and staffing guidance."
    )
    user_prompt = (
        f"Project: {project_name}\nGoal: {goal}\nTimeline: {timeline_weeks} weeks\nTeam size: {team_size}"
    )
    llm_text, provider = _call_llm_if_configured(system_prompt, user_prompt)

    p1 = max(1, timeline_weeks // 4)
    p2 = max(1, timeline_weeks // 2)
    p3 = max(1, timeline_weeks - p1 - p2)

    if not llm_text:
        llm_text = (
            f"### Strategic Plan: {project_name}\n\n"
            f"**Objective:** {goal}\n"
            f"**Horizon:** {timeline_weeks} weeks across {team_size} contributors\n\n"
            f"#### Phase 1 — Discovery & Architecture (Weeks 1–{p1})\n"
            f"- Finalize scope boundaries, acceptance criteria, and technical RFCs.\n"
            f"- Align {team_size} team members on ownership areas and milestone checkpoints.\n"
            f"- Establish CI/CD, environments, and core telemetry metrics.\n\n"
            f"#### Phase 2 — Core Execution & Integration (Weeks {p1 + 1}–{p1 + p2})\n"
            f"- Deliver primary feature slices in weekly sprints with Kanban visibility.\n"
            f"- Run mid-cycle design and security reviews to eliminate integration drift.\n"
            f"- Maintain ≥80% automated test coverage on critical workflows.\n\n"
            f"#### Phase 3 — Hardening, QA & Launch (Weeks {p1 + p2 + 1}–{timeline_weeks})\n"
            f"- Execute end-to-end regression testing, load verification, and doc handoff.\n"
            f"- Conduct stakeholder demo and post-launch monitoring checklist.\n\n"
            f"#### Key Risks & Mitigations\n"
            f"- **Scope creep:** Lock weekly sprint commitments via Project Flow priority levels.\n"
            f"- **Dependency bottlenecks:** Surface blocked tasks early in Team Discussions."
        )

    record = AIGeneration(
        user_id=user.id,
        project_id=project_id,
        feature="project_plan",
        prompt=user_prompt,
        response=llm_text,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    record._provider = provider  # type: ignore[attr-defined]
    record._structured = {  # type: ignore[attr-defined]
        "phases": [
            {"name": "Discovery & Architecture", "weeks": f"1-{p1}"},
            {"name": "Core Execution", "weeks": f"{p1 + 1}-{p1 + p2}"},
            {"name": "Hardening & Launch", "weeks": f"{p1 + p2 + 1}-{timeline_weeks}"},
        ]
    }
    return record


def generate_task_breakdown(
    db: Session,
    user: User,
    objective: str,
    project_id: Optional[str] = None,
    context: Optional[str] = None,
) -> AIGeneration:
    system_prompt = (
        "You are Project Flow AI Copilot. Break down the objective into 5-7 concrete tasks with priorities and hour estimates."
    )
    user_prompt = f"Objective: {objective}\nContext: {context or 'General workspace deliverable'}"
    llm_text, provider = _call_llm_if_configured(system_prompt, user_prompt)

    suggested_tasks = [
        {
            "title": f"Define specification & acceptance criteria for: {objective[:60]}",
            "priority": "high",
            "estimated_hours": 3,
            "subtasks": ["Draft requirements doc", "Review edge cases with team"],
        },
        {
            "title": "Design data model & API contract",
            "priority": "high",
            "estimated_hours": 4,
            "subtasks": ["Validate schema constraints", "Document request/response types"],
        },
        {
            "title": "Implement core backend endpoints & validation",
            "priority": "medium",
            "estimated_hours": 6,
            "subtasks": ["Build service layer", "Add error handling & logging"],
        },
        {
            "title": "Build responsive frontend UI & state integration",
            "priority": "medium",
            "estimated_hours": 6,
            "subtasks": ["Create glassmorphic components", "Verify mobile & dark mode"],
        },
        {
            "title": "Write automated tests & QA verification",
            "priority": "high",
            "estimated_hours": 4,
            "subtasks": ["Add integration tests", "Run end-to-end smoke check"],
        },
    ]

    if not llm_text:
        lines = [f"### Recommended Task Breakdown\n\n**Objective:** {objective}\n"]
        for idx, item in enumerate(suggested_tasks, start=1):
            lines.append(
                f"{idx}. **{item['title']}** (`{item['priority'].upper()}` · ~{item['estimated_hours']}h)"
            )
            for sub in item["subtasks"]:
                lines.append(f"   - [ ] {sub}")
        llm_text = "\n".join(lines)

    record = AIGeneration(
        user_id=user.id,
        project_id=project_id,
        feature="task_breakdown",
        prompt=user_prompt,
        response=llm_text,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    record._provider = provider  # type: ignore[attr-defined]
    record._structured = {"suggested_tasks": suggested_tasks}  # type: ignore[attr-defined]
    return record


def summarize_meeting_notes(
    db: Session,
    user: User,
    notes: str,
    project_id: Optional[str] = None,
) -> AIGeneration:
    system_prompt = (
        "Summarize the meeting notes into: 1) Executive Summary, 2) Key Decisions, 3) Action Items with Owners, 4) Open Questions."
    )
    llm_text, provider = _call_llm_if_configured(system_prompt, notes)

    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", notes.strip()) if len(s.strip()) > 8]
    action_candidates = [
        s for s in sentences if any(k in s.lower() for k in ("will", "need", "todo", "action", "follow", "create", "fix", "ship", "review"))
    ][:5]
    if not action_candidates:
        action_candidates = sentences[:3]

    if not llm_text:
        summary_lead = " ".join(sentences[:2]) if sentences else notes[:220]
        actions_md = "\n".join(f"- [ ] {item}" for item in action_candidates) or "- [ ] Review notes and assign owners"
        llm_text = (
            f"### Meeting Note Summary\n\n"
            f"#### Executive Summary\n{summary_lead}\n\n"
            f"#### Action Items\n{actions_md}\n\n"
            f"#### Key Follow-Ups\n"
            f"- Confirm owners and target deadlines inside the Project Flow Task Board.\n"
            f"- Share this summary in Team Discussions for asynchronous sign-off."
        )

    record = AIGeneration(
        user_id=user.id,
        project_id=project_id,
        feature="summarize_notes",
        prompt=notes[:1000],
        response=llm_text,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    record._provider = provider  # type: ignore[attr-defined]
    record._structured = {"action_items": action_candidates}  # type: ignore[attr-defined]
    return record


def generate_productivity_insights(
    db: Session,
    user: User,
    project_id: Optional[str] = None,
    focus_area: Optional[str] = "overall",
) -> AIGeneration:
    task_query = db.query(Task).filter(Task.parent_task_id.is_(None))
    if project_id:
        task_query = task_query.filter(Task.project_id == project_id)
    tasks = task_query.all()

    total = len(tasks)
    done = sum(1 for t in tasks if t.status == "done")
    in_progress = sum(1 for t in tasks if t.status == "in_progress")
    urgent = sum(1 for t in tasks if t.priority in ("high", "urgent") and t.status != "done")
    now = datetime.now(timezone.utc)
    overdue = 0
    for t in tasks:
        if t.due_date and t.status != "done":
            due = t.due_date if t.due_date.tzinfo else t.due_date.replace(tzinfo=timezone.utc)
            if due < now:
                overdue += 1

    completion_rate = round((done / total) * 100, 1) if total else 0.0
    stats_summary = (
        f"Total top-level tasks: {total}, Completed: {done} ({completion_rate}%), "
        f"In Progress: {in_progress}, High/Urgent open: {urgent}, Overdue: {overdue}, Focus: {focus_area}"
    )

    llm_text, provider = _call_llm_if_configured(
        "Provide crisp productivity insights and bottleneck recommendations based on workspace metrics.",
        stats_summary,
    )
    if not llm_text:
        wip_note = (
            "Work-in-progress load is healthy."
            if in_progress <= max(3, total // 2)
            else "High WIP detected — consider finishing active cards before pulling new backlog items."
        )
        llm_text = (
            f"### Workspace Productivity Insights\n\n"
            f"- **Completion Rate:** {completion_rate}% ({done}/{total} tasks completed)\n"
            f"- **Active WIP:** {in_progress} tasks currently in progress\n"
            f"- **Priority Risk:** {urgent} high/urgent items open · {overdue} overdue\n\n"
            f"#### Recommendations\n"
            f"1. **Flow Efficiency:** {wip_note}\n"
            f"2. **Deadline Hygiene:** Triage the {overdue} overdue item(s) first and update target dates.\n"
            f"3. **Focus Window:** Batch review tasks (`in_review`) daily to keep throughput steady."
        )

    record = AIGeneration(
        user_id=user.id,
        project_id=project_id,
        feature="productivity_insights",
        prompt=stats_summary,
        response=llm_text,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    record._provider = provider  # type: ignore[attr-defined]
    record._structured = {  # type: ignore[attr-defined]
        "total_tasks": total,
        "completed_tasks": done,
        "completion_rate": completion_rate,
        "in_progress": in_progress,
        "urgent_open": urgent,
        "overdue": overdue,
    }
    return record


def generate_project_report(
    db: Session,
    user: User,
    project: Project,
    audience: str = "executive",
) -> AIGeneration:
    tasks = db.query(Task).filter(Task.project_id == project.id, Task.parent_task_id.is_(None)).all()
    done = [t for t in tasks if t.status == "done"]
    in_prog = [t for t in tasks if t.status == "in_progress"]
    blocked_or_urgent = [t for t in tasks if t.priority in ("high", "urgent") and t.status != "done"]

    prompt_ctx = (
        f"Project {project.name} ({project.key}), status={project.status}, progress={project.progress}%, "
        f"audience={audience}, total_tasks={len(tasks)}, done={len(done)}, in_progress={len(in_prog)}"
    )
    llm_text, provider = _call_llm_if_configured(
        f"Write a structured {audience} project status report in markdown.",
        prompt_ctx,
    )
    if not llm_text:
        highlights = "\n".join(f"- {t.title}" for t in done[:4]) or "- Initial setup and planning milestones underway"
        active_items = "\n".join(f"- {t.title} (`{t.priority}`)" for t in in_prog[:4]) or "- No tasks currently in progress"
        risks = "\n".join(f"- {t.title} (`{t.priority}`)" for t in blocked_or_urgent[:3]) or "- No critical blockers flagged"
        llm_text = (
            f"### {audience.title()} Status Report: {project.name} (`{project.key}`)\n\n"
            f"**Status:** {project.status.replace('_', ' ').title()} | "
            f"**Priority:** {project.priority.title()} | "
            f"**Overall Progress:** {project.progress}%\n\n"
            f"#### Completed Highlights\n{highlights}\n\n"
            f"#### Currently In Flight\n{active_items}\n\n"
            f"#### High-Priority Watchlist\n{risks}"
        )

    record = AIGeneration(
        user_id=user.id,
        project_id=project.id,
        feature="project_report",
        prompt=prompt_ctx,
        response=llm_text,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    record._provider = provider  # type: ignore[attr-defined]
    record._structured = {  # type: ignore[attr-defined]
        "project_id": project.id,
        "progress": project.progress,
        "total_tasks": len(tasks),
        "completed_tasks": len(done),
    }
    return record
