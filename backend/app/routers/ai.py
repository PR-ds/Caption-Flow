from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.models import AIGeneration, Project, User
from app.schemas.schemas import (
    AIProductivityRequest,
    AIProjectPlanRequest,
    AIProjectReportRequest,
    AIResponse,
    AISummarizeNotesRequest,
    AITaskBreakdownRequest,
)
from app.services.ai_service import (
    generate_productivity_insights,
    generate_project_plan,
    generate_project_report,
    generate_task_breakdown,
    summarize_meeting_notes,
)

router = APIRouter(prefix="/ai", tags=["AI Assistant"])


def _to_ai_response(rec: AIGeneration) -> AIResponse:
    return AIResponse(
        id=rec.id,
        feature=rec.feature,
        content=rec.response,
        structured=getattr(rec, "_structured", {}),
        provider=getattr(rec, "_provider", "projectflow-local-copilot"),
        created_at=rec.created_at,
    )


@router.post("/project-plan", response_model=AIResponse)
def ai_project_plan(
    payload: AIProjectPlanRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rec = generate_project_plan(
        db=db,
        user=current_user,
        project_name=payload.project_name,
        goal=payload.goal,
        timeline_weeks=payload.timeline_weeks,
        team_size=payload.team_size,
        project_id=payload.project_id,
    )
    return _to_ai_response(rec)


@router.post("/task-breakdown", response_model=AIResponse)
def ai_task_breakdown(
    payload: AITaskBreakdownRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rec = generate_task_breakdown(
        db=db,
        user=current_user,
        objective=payload.objective,
        project_id=payload.project_id,
        context=payload.context,
    )
    return _to_ai_response(rec)


@router.post("/summarize-notes", response_model=AIResponse)
def ai_summarize_notes(
    payload: AISummarizeNotesRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rec = summarize_meeting_notes(
        db=db,
        user=current_user,
        notes=payload.notes,
        project_id=payload.project_id,
    )
    return _to_ai_response(rec)


@router.post("/productivity-insights", response_model=AIResponse)
def ai_productivity_insights(
    payload: AIProductivityRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rec = generate_productivity_insights(
        db=db,
        user=current_user,
        project_id=payload.project_id,
        focus_area=payload.focus_area,
    )
    return _to_ai_response(rec)


@router.post("/project-report", response_model=AIResponse)
def ai_project_report(
    payload: AIProjectReportRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(Project.id == payload.project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    rec = generate_project_report(
        db=db,
        user=current_user,
        project=project,
        audience=payload.audience,
    )
    return _to_ai_response(rec)


@router.get("/history", response_model=List[AIResponse])
def ai_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    records = (
        db.query(AIGeneration)
        .filter(AIGeneration.user_id == current_user.id)
        .order_by(AIGeneration.created_at.desc())
        .limit(15)
        .all()
    )
    return [_to_ai_response(r) for r in records]
