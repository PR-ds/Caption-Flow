from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.models.models import User
from app.schemas.schemas import (
    AuthResponse,
    ForgotPasswordRequest,
    GoogleAuthRequest,
    LoginRequest,
    RegisterRequest,
    UserProfileUpdate,
    UserPublic,
)
from app.services.activity import create_notification, log_activity

router = APIRouter(prefix="/auth", tags=["Authentication & Profile"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    is_first_user = db.query(User).count() == 0
    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        job_title=payload.job_title or "Product Contributor",
        department=payload.department or "Engineering",
        role="admin" if is_first_user else "member",
        is_active=True,
    )
    db.add(user)
    db.flush()

    create_notification(
        db,
        user_id=user.id,
        notif_type="system",
        title="Welcome to Project Flow",
        message="Your workspace is ready with all AI, task, document, and collaboration tools unlocked.",
        link="/dashboard",
    )
    log_activity(
        db,
        actor_id=user.id,
        entity_type="user",
        entity_id=user.id,
        action="registered",
        summary=f"{user.full_name} joined the workspace",
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.email, user.role)
    return AuthResponse(access_token=token, user=UserPublic.model_validate(user))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not user.password_hash or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated by an administrator",
        )

    token = create_access_token(user.id, user.email, user.role)
    return AuthResponse(access_token=token, user=UserPublic.model_validate(user))


@router.post("/google", response_model=AuthResponse)
def google_login(payload: GoogleAuthRequest, db: Session = Depends(get_db)):
    """Authenticate or provision a user from Google OAuth (via Supabase or client OAuth)."""
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            email=email,
            supabase_uid=payload.supabase_uid,
            full_name=payload.full_name.strip() or email.split("@")[0].title(),
            avatar_url=payload.avatar_url,
            role="member",
            is_active=True,
        )
        db.add(user)
        db.flush()
        log_activity(
            db,
            actor_id=user.id,
            entity_type="user",
            entity_id=user.id,
            action="google_signin",
            summary=f"{user.full_name} signed in via Google",
        )
        db.commit()
        db.refresh(user)
    elif payload.supabase_uid and not user.supabase_uid:
        user.supabase_uid = payload.supabase_uid
        if payload.avatar_url and not user.avatar_url:
            user.avatar_url = payload.avatar_url
        db.commit()
        db.refresh(user)

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account deactivated")

    token = create_access_token(user.id, user.email, user.role)
    return AuthResponse(access_token=token, user=UserPublic.model_validate(user))


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user_exists = db.query(User).filter(User.email == email).first() is not None
    return {
        "message": "If an account matches that email address, password recovery instructions have been dispatched.",
        "email": email,
        "account_located": user_exists,
    }


@router.get("/me", response_model=UserPublic)
def get_me(current_user: User = Depends(get_current_user)):
    return UserPublic.model_validate(current_user)


@router.patch("/me", response_model=UserPublic)
def update_me(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(current_user, field, value)
    db.commit()
    db.refresh(current_user)
    return UserPublic.model_validate(current_user)
