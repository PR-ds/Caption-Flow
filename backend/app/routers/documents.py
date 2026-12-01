import os
import re
import uuid
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.models import Document, Project, User
from app.schemas.schemas import DocumentOut
from app.services.activity import log_activity
from app.services.serializers import serialize_document

router = APIRouter(prefix="/documents", tags=["Document Center"])


def _safe_filename(name: str) -> str:
    clean = re.sub(r"[^a-zA-Z0-9._-]", "_", Path(name).name)
    return clean or "document.bin"


@router.get("")
def list_documents(
    project_id: Optional[str] = None,
    folder: Optional[str] = None,
    q: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Document).options(
        joinedload(Document.project), joinedload(Document.uploader)
    )
    if project_id:
        query = query.filter(Document.project_id == project_id)
    if folder:
        query = query.filter(Document.folder == folder)
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(
            Document.title.ilike(term)
            | Document.file_name.ilike(term)
            | Document.folder.ilike(term)
            | Document.summary.ilike(term)
        )

    docs = query.order_by(Document.created_at.desc()).all()
    recent = (
        db.query(Document)
        .options(joinedload(Document.project), joinedload(Document.uploader))
        .order_by(Document.created_at.desc())
        .limit(4)
        .all()
    )
    return {
        "documents": [serialize_document(d) for d in docs],
        "recent_files": [serialize_document(d) for d in recent],
    }


@router.post("/upload", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    project_id: Optional[str] = Form(None),
    folder: str = Form("General"),
    summary: Optional[str] = Form(None),
    tags: Optional[str] = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    if project_id:
        project = db.query(Project).filter(Project.id == project_id).first()
        if not project:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    raw_bytes = await file.read()
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    if len(raw_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds {settings.MAX_UPLOAD_MB}MB upload limit",
        )

    safe_name = _safe_filename(file.filename or "upload.bin")
    stored_name = f"{uuid.uuid4().hex}_{safe_name}"
    dest_path = settings.UPLOAD_DIR / stored_name
    dest_path.write_bytes(raw_bytes)

    parsed_tags: List[str] = [t.strip() for t in (tags or "").split(",") if t.strip()]
    doc = Document(
        project_id=project_id or None,
        uploader_id=current_user.id,
        title=(title or Path(safe_name).stem).strip(),
        file_name=safe_name,
        mime_type=file.content_type or "application/octet-stream",
        file_size=len(raw_bytes),
        storage_path=str(dest_path),
        folder=(folder or "General").strip(),
        summary=summary,
        tags=parsed_tags,
    )
    db.add(doc)
    db.flush()

    log_activity(
        db,
        actor_id=current_user.id,
        project_id=doc.project_id,
        entity_type="document",
        entity_id=doc.id,
        action="uploaded",
        summary=f"{current_user.full_name} uploaded document \"{doc.title}\"",
    )
    db.commit()

    loaded = (
        db.query(Document)
        .options(joinedload(Document.project), joinedload(Document.uploader))
        .filter(Document.id == doc.id)
        .first()
    )
    return serialize_document(loaded)


@router.get("/{doc_id}/download")
def download_document(
    doc_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    path = Path(doc.storage_path)
    if not path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stored file missing on disk")
    return FileResponse(path=str(path), media_type=doc.mime_type, filename=doc.file_name)


@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    doc_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    try:
        if doc.storage_path and os.path.exists(doc.storage_path):
            os.remove(doc.storage_path)
    except OSError:
        pass

    title = doc.title
    project_id = doc.project_id
    db.delete(doc)
    log_activity(
        db,
        actor_id=current_user.id,
        project_id=project_id,
        entity_type="document",
        entity_id=doc_id,
        action="deleted",
        summary=f"{current_user.full_name} deleted document \"{title}\"",
    )
    db.commit()
    return None
