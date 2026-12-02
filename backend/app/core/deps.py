from datetime import datetime, timezone
from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.models import User

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Resolve and validate the authenticated Project Flow user from a Bearer JWT."""
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    payload = decode_access_token(credentials.credentials)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
        )

    sub = payload.get("sub")
    email = payload.get("email")

    user: Optional[User] = None
    if sub:
        user = db.query(User).filter((User.id == sub) | (User.supabase_uid == sub)).first()
    if not user and email:
        user = db.query(User).filter(User.email == email.lower()).first()

    # Auto-provision Supabase-authenticated users on first API call
    if not user and email:
        user_meta = payload.get("user_metadata") or {}
        full_name = user_meta.get("full_name") or email.split("@")[0].replace(".", " ").title()
        user = User(
            supabase_uid=sub,
            email=email.lower(),
            full_name=full_name,
            avatar_url=user_meta.get("avatar_url"),
            role="member",
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is deactivated",
        )

    user.last_seen_at = datetime.now(timezone.utc)
    db.commit()
    return user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Ensure the current user holds the admin role."""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access required",
        )
    return current_user
