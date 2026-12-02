from datetime import datetime, timedelta, timezone
import hmac
import jwt
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired
from pwdlib import PasswordHash
from fastapi import HTTPException, Request, status
from app.core.config import settings

password_hasher = PasswordHash.recommended()
csrf_serializer = URLSafeTimedSerializer(settings.secret_key, salt="scholarreview-csrf")

def hash_password(password: str) -> str:
    return password_hasher.hash(password)

def verify_password(password: str, hashed: str) -> bool:
    try:
        return password_hasher.verify(password, hashed)
    except Exception:
        return False

def create_access_token(user_id: int) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode({"sub": str(user_id), "iat": now, "exp": now + timedelta(minutes=settings.access_token_minutes), "type": "access"}, settings.secret_key, algorithm="HS256")

def create_csrf_token() -> str:
    return csrf_serializer.dumps("csrf")

def validate_csrf(request: Request) -> None:
    cookie = request.cookies.get("csrf_token")
    header = request.headers.get("X-CSRF-Token")
    if not cookie or not header or not hmac.compare_digest(cookie, header):
        raise HTTPException(status_code=403, detail="CSRF validation failed.")
    try:
        csrf_serializer.loads(header, max_age=43200)
    except (BadSignature, SignatureExpired):
        raise HTTPException(status_code=403, detail="CSRF token is invalid or expired.")
