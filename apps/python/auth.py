import base64
import binascii
import hashlib
import hmac
import logging
import os
import re
import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import text
from sqlalchemy.engine import RowMapping
from sqlalchemy.exc import IntegrityError

from db import engine
from rate_limit import RateLimiter

logger = logging.getLogger("api.auth")
router = APIRouter(prefix="/auth", tags=["auth"])

PASSWORD_HASH_ITERATIONS = 600_000
PASSWORD_HASH_NAME = "pbkdf2_sha256"
AUTH_COOKIE_NAME = "auth_token"
AUTH_COOKIE_PATH = "/api"
AUTH_TOKEN_TTL_SECONDS = 30 * 60
AUTH_TOKEN_ALGORITHM = "HS256"
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class RegisterRequest(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("first_name", "last_name", mode="before")
    @classmethod
    def strip_name(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        if not EMAIL_PATTERN.fullmatch(value):
            raise ValueError("Adresse e-mail invalide.")
        return value


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return value.strip().lower() if isinstance(value, str) else value


class AuthenticatedUser(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str
    is_admin: bool = False


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        PASSWORD_HASH_ITERATIONS,
        dklen=32,
    )
    salt_text = base64.urlsafe_b64encode(salt).decode("ascii").rstrip("=")
    digest_text = base64.urlsafe_b64encode(digest).decode("ascii").rstrip("=")
    return f"{PASSWORD_HASH_NAME}${PASSWORD_HASH_ITERATIONS}${salt_text}${digest_text}"


def verify_password(password: str, encoded_hash: str) -> bool:
    try:
        algorithm, iteration_text, salt_text, digest_text = encoded_hash.split("$")
        iterations = int(iteration_text)
        if algorithm != PASSWORD_HASH_NAME or iterations != PASSWORD_HASH_ITERATIONS:
            return False
        salt = base64.urlsafe_b64decode(salt_text + "=" * (-len(salt_text) % 4))
        expected_digest = base64.urlsafe_b64decode(digest_text + "=" * (-len(digest_text) % 4))
    except (ValueError, binascii.Error):
        return False

    actual_digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        iterations,
        dklen=32,
    )
    return hmac.compare_digest(actual_digest, expected_digest)


_DUMMY_PASSWORD_HASH = hash_password("not-a-real-account-password")


def _auth_secret() -> str:
    secret = os.environ.get("AUTH_SECRET", "")
    if len(secret.encode("utf-8")) < 32:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="L'authentification n'est pas configurée.",
        )
    return secret


def _secure_cookie() -> bool:
    return os.environ.get("AUTH_COOKIE_SECURE", "false").lower() == "true"


def _set_auth_cookie(response: Response, user_id: int, secret: str) -> None:
    token = jwt.encode(
        {
            "sub": str(user_id),
            "exp": datetime.now(UTC) + timedelta(seconds=AUTH_TOKEN_TTL_SECONDS),
        },
        secret,
        algorithm=AUTH_TOKEN_ALGORITHM,
    )
    response.set_cookie(
        key=AUTH_COOKIE_NAME,
        value=token,
        max_age=AUTH_TOKEN_TTL_SECONDS,
        path=AUTH_COOKIE_PATH,
        secure=_secure_cookie(),
        httponly=True,
        samesite="lax",
    )


def _public_user(row: RowMapping) -> AuthenticatedUser:
    return AuthenticatedUser(
        id=int(row["id"]),
        first_name=str(row["first_name"]),
        last_name=str(row["last_name"]),
        email=str(row["email"]),
    )


def _current_user(request: Request) -> AuthenticatedUser:
    token = request.cookies.get(AUTH_COOKIE_NAME)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentification requise.",
        )

    secret = _auth_secret()
    try:
        claims = jwt.decode(
            token,
            secret,
            algorithms=[AUTH_TOKEN_ALGORITHM],
            options={"require": ["exp", "sub"]},
        )
        user_id = int(claims["sub"])
    except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session invalide ou expirée.",
        ) from None

    with engine.connect() as connection:
        row = (
            connection.execute(
                text(
                    "SELECT id, prénom AS first_name, nom AS last_name, mail AS email "
                    "FROM users WHERE id = :id"
                ),
                {"id": user_id},
            )
            .mappings()
            .one_or_none()
        )

    if row is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session invalide.")
    return _public_user(row)


CurrentUser = Annotated[AuthenticatedUser, Depends(_current_user)]


def is_admin(user: AuthenticatedUser) -> bool:
    return is_admin_email(user.email)


def is_admin_email(email: str) -> bool:
    admin_emails = {
        email.strip().lower()
        for email in os.environ.get("ADMIN_EMAILS", "").split(",")
        if email.strip()
    }
    return email.strip().lower() in admin_emails


def require_admin(user: CurrentUser) -> AuthenticatedUser:
    if not is_admin(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès réservé aux administrateurs.",
        )
    return user


@router.post(
    "/register",
    response_model=AuthenticatedUser,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(RateLimiter(5))],
)
def register(payload: RegisterRequest, response: Response) -> AuthenticatedUser:
    if is_admin_email(payload.email):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Ce compte doit être créé par un administrateur.",
        )
    secret = _auth_secret()
    try:
        with engine.begin() as connection:
            result = connection.execute(
                text(
                    "INSERT INTO users (nom, prénom, mail, password_hash) "
                    "VALUES (:last_name, :first_name, :email, :password_hash)"
                ),
                {
                    "last_name": payload.last_name,
                    "first_name": payload.first_name,
                    "email": payload.email,
                    "password_hash": hash_password(payload.password),
                },
            )
    except IntegrityError as exc:
        original_args = getattr(exc.orig, "args", ())
        if original_args and original_args[0] == 1062:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Un compte avec cette adresse e-mail existe déjà.",
            ) from None
        raise

    if result.lastrowid is None:
        logger.error("MySQL did not return an ID after creating a user")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Impossible de créer le compte.",
        )

    user = AuthenticatedUser(
        id=result.lastrowid,
        first_name=payload.first_name,
        last_name=payload.last_name,
        email=payload.email,
    )
    _set_auth_cookie(response, user.id, secret)
    return user


@router.post(
    "/login",
    response_model=AuthenticatedUser,
    dependencies=[Depends(RateLimiter(10))],
)
def login(payload: LoginRequest, response: Response) -> AuthenticatedUser:
    secret = _auth_secret()
    with engine.connect() as connection:
        row = (
            connection.execute(
                text(
                    "SELECT id, prénom AS first_name, nom AS last_name, "
                    "mail AS email, password_hash "
                    "FROM users WHERE mail = :email"
                ),
                {"email": payload.email},
            )
            .mappings()
            .one_or_none()
        )

    stored_hash = str(row["password_hash"]) if row is not None else _DUMMY_PASSWORD_HASH
    if row is None or not verify_password(payload.password, stored_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Adresse e-mail ou mot de passe invalide.",
        )

    user = _public_user(row)
    _set_auth_cookie(response, user.id, secret)
    return user


@router.get("/me", response_model=AuthenticatedUser)
def me(user: CurrentUser) -> AuthenticatedUser:
    return user.model_copy(update={"is_admin": is_admin(user)})


@router.post("/logout")
def logout(response: Response) -> dict[str, str]:
    response.delete_cookie(
        key=AUTH_COOKIE_NAME,
        path=AUTH_COOKIE_PATH,
        secure=_secure_cookie(),
        httponly=True,
        samesite="lax",
    )
    return {"message": "Déconnexion effectuée."}


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


@router.post("/change-password")
def change_password(payload: ChangePasswordRequest, user: CurrentUser) -> dict[str, str]:
    with engine.begin() as connection:
        row = (
            connection.execute(
                text("SELECT password_hash FROM users WHERE id = :id"),
                {"id": user.id},
            )
            .mappings()
            .one_or_none()
        )
        if row is None or not verify_password(payload.current_password, str(row["password_hash"])):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Mot de passe actuel invalide.",
            )
        connection.execute(
            text("UPDATE users SET password_hash = :password_hash WHERE id = :id"),
            {"password_hash": hash_password(payload.new_password), "id": user.id},
        )
    return {"message": "Mot de passe modifié."}
