from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session
from slowapi import Limiter
from slowapi.util import get_remote_address
from app.core.config import settings
from app.core.security import create_access_token, create_csrf_token, hash_password, validate_csrf, verify_password
from app.core.dependencies import get_current_user
from app.db.database import get_db
from app.db.models import User
from app.schemas.auth import RegisterRequest, LoginRequest, UserResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])
limiter = Limiter(key_func=get_remote_address)

def set_session_cookie(response: Response, token: str):
    response.set_cookie("access_token", token, httponly=True, secure=settings.cookie_secure, samesite=settings.cookie_samesite, max_age=settings.access_token_minutes * 60, path="/")

@router.get("/csrf")
def issue_csrf(response: Response):
    token = create_csrf_token()
    response.set_cookie("csrf_token", token, httponly=False, secure=settings.cookie_secure, samesite=settings.cookie_samesite, max_age=43200, path="/")
    return {"csrf_token": token}

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def register(payload: RegisterRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    validate_csrf(request)
    email = str(payload.email).strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    user = User(full_name=" ".join(payload.full_name.split()), email=email, password_hash=hash_password(payload.password))
    db.add(user); db.commit(); db.refresh(user)
    set_session_cookie(response, create_access_token(user.id))
    return user

@router.post("/login", response_model=UserResponse)
@limiter.limit("5/minute")
def login(payload: LoginRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    validate_csrf(request)
    email = str(payload.email).strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="This account is inactive.")
    set_session_cookie(response, create_access_token(user.id))
    return user

@router.post("/logout")
def logout(request: Request, response: Response):
    validate_csrf(request)
    response.delete_cookie("access_token", path="/", httponly=True, secure=settings.cookie_secure, samesite=settings.cookie_samesite)
    response.delete_cookie("csrf_token", path="/", secure=settings.cookie_secure, samesite=settings.cookie_samesite)
    return {"message": "You have been signed out."}

@router.get("/me", response_model=UserResponse)
def me(user: User = Depends(get_current_user)):
    return user
