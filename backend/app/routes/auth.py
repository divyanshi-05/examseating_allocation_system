import hashlib
import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Annotated

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.examination import Admin, AdminSession

router = APIRouter(prefix="/auth", tags=["Authentication"])
bearer = HTTPBearer(auto_error=False)
password_hasher = PasswordHasher()


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


def get_admin_session(
    db: Annotated[Session, Depends(get_db)],
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
):
    session = db.get(AdminSession, token_hash(credentials.credentials)) if credentials else None
    if session is None or session.expires_at <= utc_now():
        raise HTTPException(401, "Valid admin token required", headers={"WWW-Authenticate": "Bearer"})
    return session


def require_admin(
    db: Annotated[Session, Depends(get_db)],
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
):
    get_admin_session(db, credentials)


def require_device(credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]):
    expected = os.getenv("VERIFICATION_TOKEN", "").encode()
    if not expected or not credentials or not secrets.compare_digest(expected, credentials.credentials.encode()):
        raise HTTPException(401, "Valid device token required", headers={"WWW-Authenticate": "Bearer"})


class Login(BaseModel):
    username: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=1, max_length=256)


@router.post("/login")
def login(payload: Login, response: Response, db: Session = Depends(get_db)):
    admin = db.scalar(select(Admin).where(Admin.username == payload.username.strip().lower()))
    if not admin:
        raise HTTPException(401, "Invalid username or password")
    try:
        password_hasher.verify(admin.password_hash, payload.password)
    except VerifyMismatchError as error:
        raise HTTPException(401, "Invalid username or password") from error
    now = utc_now()
    token = secrets.token_urlsafe(32)
    db.execute(delete(AdminSession).where(AdminSession.expires_at <= now))
    db.add(AdminSession(token_hash=token_hash(token), admin_id=admin.id, expires_at=now + timedelta(hours=8)))
    db.commit()
    response.headers["Cache-Control"] = "no-store"
    return {"access_token": token, "token_type": "bearer", "expires_in": 28800}


@router.post("/logout", status_code=204)
def logout(
    session: Annotated[AdminSession, Depends(get_admin_session)],
    db: Session = Depends(get_db),
):
    db.delete(session)
    db.commit()
